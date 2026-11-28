import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom, Observable } from 'rxjs';
import { Confirmacion } from '../../core/services/confirmacion';
import { MensajeResponse, mensajeDeError, Pagina } from '../../core/respuestas';
import { Paginador } from '../../shared/components/paginador/paginador';
import { RolesService, RolGestion } from './roles.service';

//P-Gestion Roles:
@Component({
  selector: 'app-roles',
  imports: [FormsModule, ReactiveFormsModule, Paginador],
  templateUrl: './roles.html'
})
export class Roles implements OnInit {
  private readonly rolesService = inject(RolesService);
  private readonly confirmacion = inject(Confirmacion);

  textoFiltro = '';
  filtro = signal('');
  estado = signal(1);
  numeroPagina = signal(0);

  pagina = signal<Pagina<RolGestion>>({ contenido: [], pagina: 0, totalPaginas: 0, totalElementos: 0 });
  cargando = signal(false);
  aviso = signal<{ texto: string; error: boolean } | null>(null);
  private temporizadorAviso: ReturnType<typeof setTimeout> | undefined;

  //undefined=cerrada, null=adicionar, rol=modificar
  editando = signal<RolGestion | null | undefined>(undefined);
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
    this.rolesService.listar(this.filtro(), this.estado(), this.numeroPagina()).subscribe({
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

  //P-Eliminar Datos del Rol y Habilitar Roles Eliminados:
  async eliminar(r: RolGestion): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Eliminar datos del ROL?'))) return;
    this.ejecutar(this.rolesService.eliminar(r.codr));
  }

  async habilitar(r: RolGestion): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Habilitar el Rol?'))) return;
    this.ejecutar(this.rolesService.habilitar(r.codr));
  }

  private async ejecutar(peticion: Observable<MensajeResponse<RolGestion>>): Promise<void> {
    try {
      const respuesta = await firstValueFrom(peticion);
      this.mostrarAviso(respuesta.message, false);
      this.cargar();
    } catch (err) {
      this.mostrarAviso(mensajeDeError(err), true);
    }
  }

  //P-Adicionar Nuevo Rol y Modificar Datos del Rol:
  abrirNuevo(): void {
    this.form.reset({ nombre: '' });
    this.abrirVentana(null);
  }

  abrirModificar(r: RolGestion): void {
    this.form.reset({ nombre: r.nombre });
    this.abrirVentana(r);
  }

  private abrirVentana(rol: RolGestion | null): void {
    this.enviado.set(false);
    this.errorForm.set('');
    this.editando.set(rol);
  }

  async guardar(): Promise<void> {
    this.enviado.set(true);
    this.errorForm.set('');
    if (this.form.invalid) return;

    const rol = this.editando();
    const pregunta = rol ? '¿Seguro de modificar el Rol?' : '¿Seguro de guardar el nuevo Rol?';
    if (!(await this.confirmacion.preguntar(pregunta))) return;

    const nombre = this.form.value.nombre!.trim();
    this.guardando.set(true);
    try {
      const respuesta = rol
        ? await firstValueFrom(this.rolesService.modificar(rol.codr, nombre))
        : await firstValueFrom(this.rolesService.crear(nombre));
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
