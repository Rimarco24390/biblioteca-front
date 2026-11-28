import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom, Observable } from 'rxjs';
import { Confirmacion } from '../../core/services/confirmacion';
import { MensajeResponse, mensajeDeError, Pagina } from '../../core/respuestas';
import { Paginador } from '../../shared/components/paginador/paginador';
import { OpcionesTexto, Texto, TextosService } from '../textos/textos.service';
import { Ejemplar, EjemplaresService } from './ejemplares.service';

const PAGINA_VACIA = { contenido: [], pagina: 0, totalPaginas: 0, totalElementos: 0 };

//P-Gestion de Ejemplares:
@Component({
  selector: 'app-ejemplares',
  imports: [FormsModule, ReactiveFormsModule, Paginador],
  templateUrl: './ejemplares.html'
})
export class Ejemplares implements OnInit {
  private readonly textosService = inject(TextosService);
  private readonly ejemplaresService = inject(EjemplaresService);
  private readonly confirmacion = inject(Confirmacion);

  opciones = signal<OpcionesTexto>({ areas: [], editoriales: [], tipos: [], autores: [] });

  textoFiltro = '';
  filtro = signal('');
  code = signal(0);
  coda = signal(0);
  codtipo = signal(0);
  estadoTexto = signal(1);
  paginaTextos = signal(0);
  textos = signal<Pagina<Texto>>(PAGINA_VACIA);
  cargandoTextos = signal(false);

  texto = signal<Texto | null>(null);
  estado = signal(1);
  paginaEjemplares = signal(0);
  ejemplares = signal<Pagina<Ejemplar>>(PAGINA_VACIA);
  cargandoEjemplares = signal(false);

  aviso = signal<{ texto: string; error: boolean } | null>(null);
  private temporizadorAviso: ReturnType<typeof setTimeout> | undefined;

  //undefined=cerrada, null=adicionar, ejemplar=modificar
  editando = signal<Ejemplar | null | undefined>(undefined);
  enviado = signal(false);
  guardando = signal(false);
  errorForm = signal('');
  form = new FormGroup({
    codinv: new FormControl<number | null>(null, [Validators.required, Validators.min(1), Validators.max(2147483647), Validators.pattern(/^\d+$/)])
  });

  ngOnInit(): void {
    this.textosService.opciones().subscribe({
      next: (op) => this.opciones.set(op),
      error: (err) => this.mostrarAviso(mensajeDeError(err), true)
    });
    this.cargarTextos();
  }

  cargarTextos(): void {
    this.cargandoTextos.set(true);
    this.textosService.listar({
      filtro: this.filtro(), code: this.code(), coda: this.coda(), codtipo: this.codtipo(),
      estado: this.estadoTexto(), pagina: this.paginaTextos(), tamano: 10
    }).subscribe({
      next: (datos) => {
        this.textos.set(datos);
        this.cargandoTextos.set(false);
        const elegido = this.texto();
        if (elegido) {
          const actualizado = datos.contenido.find(t => t.codt === elegido.codt);
          if (actualizado) this.texto.set(actualizado);
        }
      },
      error: (err) => {
        this.mostrarAviso(mensajeDeError(err), true);
        this.cargandoTextos.set(false);
      }
    });
  }

  aplicarFiltro(): void {
    this.filtro.set(this.textoFiltro.trim());
    this.paginaTextos.set(0);
    this.cargarTextos();
  }

  cambiarCombo(combo: 'code' | 'coda' | 'codtipo', valor: string): void {
    this[combo].set(Number(valor));
    this.paginaTextos.set(0);
    this.cargarTextos();
  }

  cambiarEstadoTexto(estado: number): void {
    this.estadoTexto.set(estado);
    this.paginaTextos.set(0);
    this.cargarTextos();
  }

  irAPaginaTextos(numero: number): void {
    this.paginaTextos.set(numero);
    this.cargarTextos();
  }

  nombresTipos(t: Texto): string {
    return t.tipos.map(x => x.nombre).join(', ');
  }

  elegirTexto(t: Texto): void {
    this.texto.set(t);
    this.paginaEjemplares.set(0);
    this.cargarEjemplares();
  }

  cargarEjemplares(): void {
    const t = this.texto();
    if (!t) return;
    this.cargandoEjemplares.set(true);
    this.ejemplaresService.listar(t.codt, this.estado(), this.paginaEjemplares()).subscribe({
      next: (datos) => {
        if (datos.contenido.length === 0 && datos.pagina > 0) {
          this.paginaEjemplares.set(datos.pagina - 1);
          this.cargarEjemplares();
          return;
        }
        this.ejemplares.set(datos);
        this.cargandoEjemplares.set(false);
      },
      error: (err) => {
        this.mostrarAviso(mensajeDeError(err), true);
        this.cargandoEjemplares.set(false);
      }
    });
  }

  cambiarEstado(estado: number): void {
    this.estado.set(estado);
    this.paginaEjemplares.set(0);
    this.cargarEjemplares();
  }

  irAPaginaEjemplares(numero: number): void {
    this.paginaEjemplares.set(numero);
    this.cargarEjemplares();
  }

  //P-Eliminar Datos del Ejemplar y Habilitar Ejemplares Eliminados:
  async eliminar(e: Ejemplar): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Eliminar el Ejemplar?'))) return;
    this.ejecutar(this.ejemplaresService.eliminar(e.codinv));
  }

  async habilitar(e: Ejemplar): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Habilitar el Ejemplar?'))) return;
    this.ejecutar(this.ejemplaresService.habilitar(e.codinv));
  }

  private async ejecutar(peticion: Observable<MensajeResponse<Ejemplar>>): Promise<void> {
    try {
      const respuesta = await firstValueFrom(peticion);
      this.mostrarAviso(respuesta.message, false);
      this.cargarEjemplares();
    } catch (err) {
      this.mostrarAviso(mensajeDeError(err), true);
    }
  }

  //P-Adicionar Nuevo Ejemplar y Modificar Datos de Ejemplar:
  abrirNuevo(): void {
    this.form.reset({ codinv: null });
    this.abrirVentana(null);
  }

  abrirModificar(e: Ejemplar): void {
    this.form.reset({ codinv: null });
    this.abrirVentana(e);
  }

  private abrirVentana(ejemplar: Ejemplar | null): void {
    this.enviado.set(false);
    this.errorForm.set('');
    this.editando.set(ejemplar);
  }

  async guardar(): Promise<void> {
    this.enviado.set(true);
    this.errorForm.set('');
    if (this.form.invalid) return;

    const ejemplar = this.editando();
    const texto = this.texto();
    if (!texto) return;
    const pregunta = ejemplar ? '¿Seguro de modificar el número de inventario?' : '¿Seguro de guardar el nuevo Ejemplar?';
    if (!(await this.confirmacion.preguntar(pregunta))) return;

    const codinv = Number(this.form.value.codinv);
    this.guardando.set(true);
    try {
      const respuesta = ejemplar
        ? await firstValueFrom(this.ejemplaresService.modificar(ejemplar.codinv, codinv))
        : await firstValueFrom(this.ejemplaresService.crear(texto.codt, codinv));
      this.editando.set(undefined);
      this.mostrarAviso(respuesta.message, false);
      this.cargarEjemplares();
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
