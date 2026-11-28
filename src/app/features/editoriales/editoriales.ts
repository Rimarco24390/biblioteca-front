import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom, Observable } from 'rxjs';
import { Confirmacion } from '../../core/services/confirmacion';
import { MensajeResponse, mensajeDeError, Pagina } from '../../core/respuestas';
import { Editorial, EditorialesService } from './editoriales.service';

//P-Gestion Editoriales:
@Component({
  selector: 'app-editoriales',
  imports: [FormsModule, ReactiveFormsModule],
  templateUrl: './editoriales.html',
  styleUrl: './editoriales.css'
})
export class Editoriales implements OnInit {
  private readonly editorialesService = inject(EditorialesService);
  private readonly confirmacion = inject(Confirmacion);

  textoFiltro = '';
  filtro = signal('');
  estado = signal(1);
  numeroPagina = signal(0);

  pagina = signal<Pagina<Editorial>>({ contenido: [], pagina: 0, totalPaginas: 0, totalElementos: 0 });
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

  //undefined=cerrada, null=adicionar, editorial=modificar
  editando = signal<Editorial | null | undefined>(undefined);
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
    this.editorialesService.listar(this.filtro(), this.estado(), this.numeroPagina()).subscribe({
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
  async eliminar(e: Editorial): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Eliminar la Editorial?'))) return;
    this.ejecutar(this.editorialesService.eliminar(e.code));
  }

  async habilitar(e: Editorial): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Habilitar la Editorial?'))) return;
    this.ejecutar(this.editorialesService.habilitar(e.code));
  }

  private async ejecutar(peticion: Observable<MensajeResponse<Editorial>>): Promise<void> {
    try {
      const respuesta = await firstValueFrom(peticion);
      this.mostrarAviso(respuesta.message, false);
      this.cargar();
    } catch (err) {
      this.mostrarAviso(mensajeDeError(err), true);
    }
  }

  //P-Adicionar Editoriales y Modificar Editoriales:
  abrirNuevo(): void {
    this.form.reset({ nombre: '' });
    this.abrirVentana(null);
  }

  abrirModificar(e: Editorial): void {
    this.form.reset({ nombre: e.nombre });
    this.abrirVentana(e);
  }

  private abrirVentana(editorial: Editorial | null): void {
    this.enviado.set(false);
    this.errorForm.set('');
    this.editando.set(editorial);
  }

  async guardar(): Promise<void> {
    this.enviado.set(true);
    this.errorForm.set('');
    if (this.form.invalid) return;

    const editorial = this.editando();
    const pregunta = editorial ? '¿Seguro de modificar la Editorial?' : '¿Seguro de guardar la Editorial?';
    if (!(await this.confirmacion.preguntar(pregunta))) return;

    const nombre = this.form.value.nombre!.trim();
    this.guardando.set(true);
    try {
      const respuesta = editorial
        ? await firstValueFrom(this.editorialesService.modificar(editorial.code, nombre))
        : await firstValueFrom(this.editorialesService.crear(nombre));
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
