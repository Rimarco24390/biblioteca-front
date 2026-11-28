import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom, Observable } from 'rxjs';
import { Confirmacion } from '../../core/services/confirmacion';
import { MensajeResponse, mensajeDeError, Pagina } from '../../core/respuestas';
import { Area, AreasService } from './areas.service';

//P-Gestion Areas:
@Component({
  selector: 'app-areas',
  imports: [FormsModule, ReactiveFormsModule],
  templateUrl: './areas.html',
  styleUrl: './areas.css'
})
export class Areas implements OnInit {
  private readonly areasService = inject(AreasService);
  private readonly confirmacion = inject(Confirmacion);

  textoFiltro = '';
  filtro = signal('');
  estado = signal(1);
  numeroPagina = signal(0);

  pagina = signal<Pagina<Area>>({ contenido: [], pagina: 0, totalPaginas: 0, totalElementos: 0 });
  cargando = signal(false);
  aviso = signal<{ texto: string; error: boolean } | null>(null);
  private temporizadorAviso: ReturnType<typeof setTimeout> | undefined;

  totalPaginas = computed(() => Math.max(1, this.pagina().totalPaginas));
  numerosPagina = computed(() => {
    const total = this.totalPaginas();
    const actual = this.pagina().pagina;
    const desde = Math.max(0, Math.min(actual - 3, total - 7));
    const hasta = Math.min(total, desde + 7);
    return Array.from({ length: hasta - desde }, (_, i) => desde + i);
  });

  //undefined=cerrada, null=adicionar, área=modificar
  editando = signal<Area | null | undefined>(undefined);
  enviado = signal(false);
  guardando = signal(false);
  errorForm = signal('');
  form = new FormGroup({
    nombre: new FormControl<string>('', [Validators.required, Validators.maxLength(40)])
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.areasService.listar(this.filtro(), this.estado(), this.numeroPagina()).subscribe({
      next: (datos) => {
        if (datos.contenido.length === 0 && datos.pagina > 0) {
          this.numeroPagina.set(datos.pagina - 1);
          this.cargar();
          return;
        }
        this.pagina.set(datos);
        this.cargando.set(false);
      },
      error: (err) => {
        this.mostrarAviso(mensajeDeError(err), true);
        this.cargando.set(false);
      }
    });
  }

  aplicarFiltro(): void {
    this.filtro.set(this.textoFiltro.trim());
    this.numeroPagina.set(0);
    this.cargar();
  }

  cambiarEstado(estado: number): void {
    this.estado.set(estado);
    this.numeroPagina.set(0);
    this.cargar();
  }

  irAPagina(numero: number): void {
    if (numero < 0 || numero >= this.totalPaginas() || numero === this.pagina().pagina) return;
    this.numeroPagina.set(numero);
    this.cargar();
  }

  //Baja y habilitar
  async eliminar(a: Area): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Eliminar el Área?'))) return;
    this.ejecutar(this.areasService.eliminar(a.coda));
  }

  async habilitar(a: Area): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Habilitar el Área?'))) return;
    this.ejecutar(this.areasService.habilitar(a.coda));
  }

  private async ejecutar(peticion: Observable<MensajeResponse<Area>>): Promise<void> {
    try {
      const respuesta = await firstValueFrom(peticion);
      this.mostrarAviso(respuesta.message, false);
      this.cargar();
    } catch (err) {
      this.mostrarAviso(mensajeDeError(err), true);
    }
  }

  //P-Adicionar Areas y Modificar Areas:
  abrirNuevo(): void {
    this.form.reset({ nombre: '' });
    this.abrirVentana(null);
  }

  abrirModificar(a: Area): void {
    this.form.reset({ nombre: a.nombre });
    this.abrirVentana(a);
  }

  private abrirVentana(area: Area | null): void {
    this.enviado.set(false);
    this.errorForm.set('');
    this.editando.set(area);
  }

  async guardar(): Promise<void> {
    this.enviado.set(true);
    this.errorForm.set('');
    if (this.form.invalid) return;

    const area = this.editando();
    const pregunta = area ? '¿Seguro de modificar el Área?' : '¿Seguro de guardar el Área?';
    if (!(await this.confirmacion.preguntar(pregunta))) return;

    const nombre = this.form.value.nombre!.trim();
    this.guardando.set(true);
    try {
      const respuesta = area
        ? await firstValueFrom(this.areasService.modificar(area.coda, nombre))
        : await firstValueFrom(this.areasService.crear(nombre));
      this.editando.set(undefined);
      this.mostrarAviso(respuesta.message, false);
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
    this.editando.set(undefined);
  }

  private mostrarAviso(texto: string, error: boolean): void {
    clearTimeout(this.temporizadorAviso);
    this.aviso.set({ texto, error });
    this.temporizadorAviso = setTimeout(() => this.aviso.set(null), 5000);
  }
}
