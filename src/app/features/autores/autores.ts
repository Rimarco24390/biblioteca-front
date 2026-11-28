import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { firstValueFrom, Observable } from 'rxjs';
import { Confirmacion } from '../../core/services/confirmacion';
import { MensajeResponse, mensajeDeError, Pagina } from '../../core/respuestas';
import { Autor, AutoresService, AutorRequest } from './autores.service';

function alMenosUnApellido(form: AbstractControl): ValidationErrors | null {
  const ap = (form.get('ap')?.value ?? '').trim();
  const am = (form.get('am')?.value ?? '').trim();
  return ap || am ? null : { sinApellido: true };
}

//P-Gestion Autores:
@Component({
  selector: 'app-autores',
  imports: [FormsModule, ReactiveFormsModule],
  templateUrl: './autores.html',
  styleUrl: './autores.css'
})
export class Autores implements OnInit {
  private readonly autoresService = inject(AutoresService);
  private readonly confirmacion = inject(Confirmacion);

  textoFiltro = '';
  filtro = signal('');
  estado = signal(1);
  numeroPagina = signal(0);

  pagina = signal<Pagina<Autor>>({ contenido: [], pagina: 0, totalPaginas: 0, totalElementos: 0 });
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

  //undefined=cerrada, null=adicionar, autor=modificar
  editando = signal<Autor | null | undefined>(undefined);
  //Ventana V: ver / imprimir
  viendo = signal<Autor | null>(null);
  enviado = signal(false);
  guardando = signal(false);
  errorForm = signal('');
  form = new FormGroup({
    nombre: new FormControl<string>('', [Validators.required, Validators.maxLength(60)]),
    ap: new FormControl<string>('', [Validators.maxLength(40)]),
    am: new FormControl<string>('', [Validators.maxLength(40)]),
    genero: new FormControl<string>('', [Validators.required])
  }, { validators: alMenosUnApellido });

  get f() { return this.form.controls; }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.autoresService.listar(this.filtro(), this.estado(), this.numeroPagina()).subscribe({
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

  apellidosYNombres(a: Autor): string {
    const apellidos = [a.ap, a.am].filter(x => x && x.trim()).join(' ');
    return apellidos ? `${apellidos}, ${a.nombre}` : a.nombre;
  }

  nombreCompleto(a: Autor): string {
    return [a.nombre, a.ap, a.am].filter(x => x && x.trim()).join(' ');
  }

  //P-Eliminar Datos de Autores y Habilitar Autores Eliminados:
  async eliminar(a: Autor): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Eliminar Datos del Autor?'))) return;
    this.ejecutar(this.autoresService.eliminar(a.coda));
  }

  async habilitar(a: Autor): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Habilitar al Autor?'))) return;
    this.ejecutar(this.autoresService.habilitar(a.coda));
  }

  private async ejecutar(peticion: Observable<MensajeResponse<Autor>>): Promise<void> {
    try {
      const respuesta = await firstValueFrom(peticion);
      this.mostrarAviso(respuesta.message, false);
      this.cargar();
    } catch (err) {
      this.mostrarAviso(mensajeDeError(err), true);
    }
  }

  //P-Adicionar Nuevo Autor y Modificar Datos de Autores:
  abrirNuevo(): void {
    this.form.reset({ nombre: '', ap: '', am: '', genero: '' });
    this.abrirVentana(null);
  }

  abrirModificar(a: Autor): void {
    this.form.reset({ nombre: a.nombre, ap: a.ap ?? '', am: a.am ?? '', genero: a.genero ?? '' });
    this.abrirVentana(a);
  }

  private abrirVentana(autor: Autor | null): void {
    this.enviado.set(false);
    this.errorForm.set('');
    this.editando.set(autor);
  }

  async guardar(): Promise<void> {
    this.enviado.set(true);
    this.errorForm.set('');
    if (this.form.invalid) return;

    const autor = this.editando();
    const pregunta = autor ? '¿Seguro de modificar los datos del Autor?' : '¿Seguro de guardar el nuevo Autor?';
    if (!(await this.confirmacion.preguntar(pregunta))) return;

    const v = this.form.getRawValue();
    const datos: AutorRequest = {
      nombre: v.nombre!.trim(),
      ap: v.ap?.trim() || null,
      am: v.am?.trim() || null,
      genero: v.genero!
    };
    this.guardando.set(true);
    try {
      const respuesta = autor
        ? await firstValueFrom(this.autoresService.modificar(autor.coda, datos))
        : await firstValueFrom(this.autoresService.crear(datos));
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

  imprimir(): void {
    window.print();
  }

  private mostrarAviso(texto: string, error: boolean): void {
    clearTimeout(this.temporizadorAviso);
    this.aviso.set({ texto, error });
    this.temporizadorAviso = setTimeout(() => this.aviso.set(null), 5000);
  }
}
