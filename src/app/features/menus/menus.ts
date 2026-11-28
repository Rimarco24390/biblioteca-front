import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom, Observable } from 'rxjs';
import { Confirmacion } from '../../core/services/confirmacion';
import { MensajeResponse, mensajeDeError, Pagina } from '../../core/respuestas';
import { Paginador } from '../../shared/components/paginador/paginador';
import { MenuGestion, MenusService } from './menus.service';

//P-Gestion Menus:
@Component({
  selector: 'app-menus',
  imports: [FormsModule, ReactiveFormsModule, Paginador],
  templateUrl: './menus.html'
})
export class Menus implements OnInit {
  private readonly menusService = inject(MenusService);
  private readonly confirmacion = inject(Confirmacion);

  textoFiltro = '';
  filtro = signal('');
  estado = signal(1);
  numeroPagina = signal(0);

  pagina = signal<Pagina<MenuGestion>>({ contenido: [], pagina: 0, totalPaginas: 0, totalElementos: 0 });
  cargando = signal(false);
  aviso = signal<{ texto: string; error: boolean } | null>(null);
  private temporizadorAviso: ReturnType<typeof setTimeout> | undefined;

  //undefined=cerrada, null=adicionar, menú=modificar
  editando = signal<MenuGestion | null | undefined>(undefined);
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
    this.menusService.listar(this.filtro(), this.estado(), this.numeroPagina()).subscribe({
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
    this.numeroPagina.set(numero);
    this.cargar();
  }

  //P-Eliminar Datos del Menu y Habilitar Menus Eliminados:
  async eliminar(m: MenuGestion): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Eliminar datos del Menú?'))) return;
    this.ejecutar(this.menusService.eliminar(m.codm));
  }

  async habilitar(m: MenuGestion): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Habilitar el Menú?'))) return;
    this.ejecutar(this.menusService.habilitar(m.codm));
  }

  private async ejecutar(peticion: Observable<MensajeResponse<MenuGestion>>): Promise<void> {
    try {
      const respuesta = await firstValueFrom(peticion);
      this.mostrarAviso(respuesta.message, false);
      this.cargar();
    } catch (err) {
      this.mostrarAviso(mensajeDeError(err), true);
    }
  }

  //P-Adicionar Nuevo Menu y Modificar Datos del Menú:
  abrirNuevo(): void {
    this.form.reset({ nombre: '' });
    this.abrirVentana(null);
  }

  abrirModificar(m: MenuGestion): void {
    this.form.reset({ nombre: m.nombre });
    this.abrirVentana(m);
  }

  private abrirVentana(menu: MenuGestion | null): void {
    this.enviado.set(false);
    this.errorForm.set('');
    this.editando.set(menu);
  }

  async guardar(): Promise<void> {
    this.enviado.set(true);
    this.errorForm.set('');
    if (this.form.invalid) return;

    const menu = this.editando();
    const pregunta = menu ? '¿Seguro de modificar el Menú?' : '¿Seguro de guardar el nuevo Menú?';
    if (!(await this.confirmacion.preguntar(pregunta))) return;

    const nombre = this.form.value.nombre!.trim();
    this.guardando.set(true);
    try {
      const respuesta = menu
        ? await firstValueFrom(this.menusService.modificar(menu.codm, nombre))
        : await firstValueFrom(this.menusService.crear(nombre));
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
