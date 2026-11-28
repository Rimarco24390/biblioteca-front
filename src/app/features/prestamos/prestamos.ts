import { Component, inject, OnInit, signal } from '@angular/core';
import { AbstractControl, FormArray, FormControl, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Confirmacion } from '../../core/services/confirmacion';
import { mensajeDeError, Pagina } from '../../core/respuestas';
import { fechaCorta, hoyIso, sumarDias } from '../../core/fechas';
import { Paginador } from '../../shared/components/paginador/paginador';
import { EjemplarLibre, EjemplaresService } from '../ejemplares/ejemplares.service';
import { Comprobante, DetallePrestamo, Estudiante, Prestamo, PrestamosService, tipoPrestamo } from './prestamos.service';

function ejemplaresValidos(lista: AbstractControl): ValidationErrors | null {
  const valores = (lista.value as (number | null)[]) ?? [];
  if (valores.length === 0) return { sinEjemplar: true };
  if (valores.some(v => !v)) return { ejemplarVacio: true };
  return new Set(valores).size === valores.length ? null : { ejemplarRepetido: true };
}

//Fecha <= Fecha Inicio <= Fecha Fin
function fechasEnOrden(form: AbstractControl): ValidationErrors | null {
  const fecha = form.get('fecha')?.value as string;
  const fini = form.get('fini')?.value as string;
  const ffin = form.get('ffin')?.value as string;
  if (fecha && fini && fini < fecha) return { inicioAntes: true };
  if (fini && ffin && ffin < fini) return { finAntes: true };
  return null;
}

//P-Gestion Prestamos de Ejemplares:
@Component({
  selector: 'app-prestamos',
  imports: [FormsModule, ReactiveFormsModule, Paginador],
  templateUrl: './prestamos.html'
})
export class Prestamos implements OnInit {
  private readonly prestamosService = inject(PrestamosService);
  private readonly ejemplaresService = inject(EjemplaresService);
  private readonly confirmacion = inject(Confirmacion);

  protected readonly fechaCorta = fechaCorta;
  protected readonly tipoPrestamo = tipoPrestamo;
  protected readonly hoy = hoyIso();

  desde = signal('');
  hasta = signal('');
  textoEstudiante = '';
  estudiante = signal('');
  estado = signal(1);
  numeroPagina = signal(0);

  pagina = signal<Pagina<Prestamo>>({ contenido: [], pagina: 0, totalPaginas: 0, totalElementos: 0 });
  cargando = signal(false);
  aviso = signal<{ texto: string; error: boolean } | null>(null);
  private temporizadorAviso: ReturnType<typeof setTimeout> | undefined;

  seleccionado = signal<Prestamo | null>(null);
  detalle = signal<DetallePrestamo[]>([]);
  cargandoDetalle = signal(false);

  //Comprobante (V)
  comprobante = signal<Comprobante | null>(null);

  //P-Adicionar Nuevo Prestamo:
  ventanaAbierta = signal(false);
  estudiantes = signal<Estudiante[]>([]);
  libres = signal<EjemplarLibre[]>([]);
  enviado = signal(false);
  guardando = signal(false);
  errorForm = signal('');
  form = new FormGroup({
    fecha: new FormControl<string>('', [Validators.required]),
    fini: new FormControl<string>('', [Validators.required]),
    ffin: new FormControl<string>('', [Validators.required]),
    tipopres: new FormControl<number | null>(null, [Validators.required]),
    ci: new FormControl<number | null>(null, [Validators.required]),
    ejemplares: new FormArray<FormControl<number | null>>([], { validators: ejemplaresValidos })
  }, { validators: fechasEnOrden });

  get f() { return this.form.controls; }
  get ejemplares() { return this.form.controls.ejemplares; }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.prestamosService.listar({
      desde: this.desde(), hasta: this.hasta(), estudiante: this.estudiante(),
      estado: this.estado(), pagina: this.numeroPagina()
    }).subscribe({
      next: (datos) => {
        if (datos.contenido.length === 0 && datos.pagina > 0) {
          this.numeroPagina.set(datos.pagina - 1);
          this.cargar();
          return;
        }
        this.pagina.set(datos);
        this.cargando.set(false);
        const elegido = this.seleccionado();
        if (elegido) {
          const actualizado = datos.contenido.find(p => p.codp === elegido.codp);
          if (actualizado) {
            this.seleccionado.set(actualizado);
          } else {
            this.seleccionado.set(null);
            this.detalle.set([]);
          }
        }
      },
      error: (err) => {
        this.mostrarAviso(mensajeDeError(err), true);
        this.cargando.set(false);
      }
    });
  }

  cambiarFecha(campo: 'desde' | 'hasta', valor: string): void {
    this[campo].set(valor);
    this.numeroPagina.set(0);
    this.cargar();
  }

  aplicarFiltro(): void {
    this.estudiante.set(this.textoEstudiante.trim());
    this.numeroPagina.set(0);
    this.cargar();
  }

  cambiarEstado(estado: number): void {
    this.estado.set(estado);
    this.numeroPagina.set(0);
    this.cargar();
  }

  irAPagina(numero: number): void {
    this.numeroPagina.set(numero);
    this.cargar();
  }

  elegir(p: Prestamo): void {
    this.seleccionado.set(p);
    this.cargarDetalle();
  }

  private cargarDetalle(): void {
    const p = this.seleccionado();
    if (!p) return;
    this.cargandoDetalle.set(true);
    this.prestamosService.detalle(p.codp).subscribe({
      next: (d) => {
        this.detalle.set(d);
        this.cargandoDetalle.set(false);
      },
      error: (err) => {
        this.mostrarAviso(mensajeDeError(err), true);
        this.cargandoDetalle.set(false);
      }
    });
  }

  //P-Eliminar Prestamo:
  async eliminar(p: Prestamo): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Eliminar el Préstamo?'))) return;
    try {
      const respuesta = await firstValueFrom(this.prestamosService.eliminar(p.codp));
      this.mostrarAviso(respuesta.message, false);
      this.cargar();
      if (this.seleccionado()?.codp === p.codp) this.cargarDetalle();
    } catch (err) {
      this.mostrarAviso(mensajeDeError(err), true);
    }
  }

  //Comprobante (V)
  ver(p: Prestamo): void {
    this.prestamosService.comprobante(p.codp).subscribe({
      next: (c) => this.comprobante.set(c),
      error: (err) => this.mostrarAviso(mensajeDeError(err), true)
    });
  }

  imprimir(): void {
    window.print();
  }

  //P-Adicionar Nuevo Prestamo:
  abrirNuevo(): void {
    const hoy = hoyIso();
    this.form.reset({ fecha: hoy, fini: hoy, ffin: sumarDias(hoy, 7), tipopres: null, ci: null });
    this.ejemplares.clear();
    this.agregarEjemplar();
    this.form.markAsPristine();
    this.enviado.set(false);
    this.errorForm.set('');
    this.ventanaAbierta.set(true);

    this.prestamosService.estudiantes().subscribe({
      next: (lista) => this.estudiantes.set(lista),
      error: (err) => this.errorForm.set(mensajeDeError(err))
    });
    this.ejemplaresService.libres().subscribe({
      next: (lista) => this.libres.set(lista),
      error: (err) => this.errorForm.set(mensajeDeError(err))
    });
  }

  agregarEjemplar(): void {
    this.ejemplares.push(new FormControl<number | null>(null, [Validators.required]));
    this.ejemplares.markAsDirty();
  }

  quitarEjemplar(indice: number): void {
    this.ejemplares.removeAt(indice);
    this.ejemplares.markAsDirty();
  }

  //Un ejemplar no se repite en dos filas
  elegidoEnOtraFila(codinv: number, fila: number): boolean {
    return this.ejemplares.controls.some((c, i) => i !== fila && c.value === codinv);
  }

  async guardar(): Promise<void> {
    this.enviado.set(true);
    this.errorForm.set('');
    if (this.form.invalid) return;
    if (!(await this.confirmacion.preguntar('¿Seguro de guardar el nuevo Préstamo?'))) return;

    const v = this.form.getRawValue();
    this.guardando.set(true);
    try {
      const respuesta = await firstValueFrom(this.prestamosService.crear({
        fecha: v.fecha!, fini: v.fini!, ffin: v.ffin!,
        tipopres: v.tipopres!, ci: v.ci!, ejemplares: v.ejemplares.map(e => e!)
      }));
      this.ventanaAbierta.set(false);
      this.mostrarAviso(respuesta.message, false);
      this.numeroPagina.set(0);
      this.seleccionado.set(respuesta.data.prestamo);
      this.detalle.set(respuesta.data.detalle);
      this.cargar();
    } catch (err) {
      this.errorForm.set(mensajeDeError(err));
    } finally {
      this.guardando.set(false);
    }
  }

  async cancelar(): Promise<void> {
    if (this.form.dirty && !(await this.confirmacion.preguntar('¿Desea cancelar? Se perderán los datos ingresados.'))) {
      return;
    }
    this.ventanaAbierta.set(false);
  }

  private mostrarAviso(texto: string, error: boolean): void {
    clearTimeout(this.temporizadorAviso);
    this.aviso.set({ texto, error });
    this.temporizadorAviso = setTimeout(() => this.aviso.set(null), 5000);
  }
}
