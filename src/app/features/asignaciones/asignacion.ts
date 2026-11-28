import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { mensajeDeError, Pagina } from '../../core/respuestas';
import { Paginador } from '../../shared/components/paginador/paginador';
import { AsignacionesService, ItemAsignacion, ItemIzquierda, TipoAsignacion } from './asignaciones.service';

interface ConfigAsignacion {
  pantalla: string;
  leyenda: string;
  tituloIzquierda: string;
  tituloDerecha: string;
  columnaIzquierda: string;
  columnaDerecha: string;
  elegir: string;
}

const CONFIG: Record<TipoAsignacion, ConfigAsignacion> = {
  procesos: {
    pantalla: 'B-17', leyenda: 'Asignación Procesos a Menú:',
    tituloIzquierda: 'Lista de Menús', tituloDerecha: 'Lista de Procesos',
    columnaIzquierda: 'LISTA DE MENUS', columnaDerecha: 'LISTA DE PROCESOS', elegir: 'un menú'
  },
  menus: {
    pantalla: 'B-18', leyenda: 'Asignación Menús a Rol:',
    tituloIzquierda: 'Lista de Roles', tituloDerecha: 'Lista de Menús',
    columnaIzquierda: 'LISTA DE ROLES', columnaDerecha: 'LISTA DE MENUS', elegir: 'un rol'
  },
  roles: {
    pantalla: 'B-19', leyenda: 'Asignación Roles a Usuario:',
    tituloIzquierda: 'Lista de Usuarios', tituloDerecha: 'Lista de Roles',
    columnaIzquierda: 'LISTA DE USUARIOS', columnaDerecha: 'LISTA DE ROLES', elegir: 'un usuario'
  }
};

const PAGINA_VACIA = { contenido: [], pagina: 0, totalPaginas: 0, totalElementos: 0 };

//P-Asignar Procesos a un Menu, Menus a un Rol y Roles a un Usuario:
@Component({
  selector: 'app-asignacion',
  imports: [FormsModule, Paginador],
  templateUrl: './asignacion.html',
  styleUrl: './asignacion.css'
})
export class Asignacion implements OnInit {
  private readonly asignacionesService = inject(AsignacionesService);

  readonly tipo: TipoAsignacion = inject(ActivatedRoute).snapshot.data['tipo'] ?? 'procesos';
  readonly config = CONFIG[this.tipo];

  aviso = signal<{ texto: string; error: boolean } | null>(null);
  private temporizadorAviso: ReturnType<typeof setTimeout> | undefined;

  //Lista izquierda (radio)
  textoIzquierda = '';
  filtroIzquierda = signal('');
  paginaIzquierda = signal(0);
  izquierda = signal<Pagina<ItemIzquierda>>(PAGINA_VACIA);
  cargandoIzquierda = signal(false);
  elegido = signal<ItemIzquierda | null>(null);

  //Lista derecha (check), modo: 0=todos, 1=asignados, 2=no asignados
  textoDerecha = '';
  filtroDerecha = signal('');
  modo = signal(0);
  paginaDerecha = signal(0);
  derecha = signal<Pagina<ItemAsignacion>>(PAGINA_VACIA);
  cargandoDerecha = signal(false);
  procesando = signal<number | null>(null);

  ngOnInit(): void {
    this.cargarIzquierda();
  }

  cargarIzquierda(): void {
    this.cargandoIzquierda.set(true);
    this.asignacionesService.listaIzquierda(this.tipo, this.filtroIzquierda(), this.paginaIzquierda()).subscribe({
      next: (datos) => {
        this.izquierda.set(datos);
        this.cargandoIzquierda.set(false);
      },
      error: (err) => {
        this.mostrarAviso(mensajeDeError(err), true);
        this.cargandoIzquierda.set(false);
      }
    });
  }

  filtrarIzquierda(): void {
    this.filtroIzquierda.set(this.textoIzquierda.trim());
    this.paginaIzquierda.set(0);
    this.cargarIzquierda();
  }

  irAPaginaIzquierda(numero: number): void {
    this.paginaIzquierda.set(numero);
    this.cargarIzquierda();
  }

  elegir(item: ItemIzquierda): void {
    this.elegido.set(item);
    this.paginaDerecha.set(0);
    this.cargarDerecha();
  }

  cargarDerecha(): void {
    const item = this.elegido();
    if (!item) return;
    this.cargandoDerecha.set(true);
    this.asignacionesService.listaDerecha(this.tipo, item.id, this.filtroDerecha(), this.modo(), this.paginaDerecha()).subscribe({
      next: (datos) => {
        if (datos.contenido.length === 0 && datos.pagina > 0) {
          this.paginaDerecha.set(datos.pagina - 1);
          this.cargarDerecha();
          return;
        }
        this.derecha.set(datos);
        this.cargandoDerecha.set(false);
      },
      error: (err) => {
        this.mostrarAviso(mensajeDeError(err), true);
        this.cargandoDerecha.set(false);
      }
    });
  }

  filtrarDerecha(): void {
    this.filtroDerecha.set(this.textoDerecha.trim());
    this.paginaDerecha.set(0);
    this.cargarDerecha();
  }

  cambiarModo(modo: number): void {
    this.modo.set(modo);
    this.paginaDerecha.set(0);
    this.cargarDerecha();
  }

  irAPaginaDerecha(numero: number): void {
    this.paginaDerecha.set(numero);
    this.cargarDerecha();
  }

  //Guarda en MEPRO, ROLME o ROLUSU
  async cambiarAsignacion(item: ItemAsignacion, marcado: boolean): Promise<void> {
    const elegido = this.elegido();
    if (!elegido) return;
    this.procesando.set(item.codigo);
    try {
      const respuesta = marcado
        ? await firstValueFrom(this.asignacionesService.asignar(this.tipo, elegido.id, item.codigo))
        : await firstValueFrom(this.asignacionesService.quitar(this.tipo, elegido.id, item.codigo));
      this.mostrarAviso(respuesta.message, false);
    } catch (err) {
      this.mostrarAviso(mensajeDeError(err), true);
    } finally {
      this.procesando.set(null);
      this.cargarDerecha();
    }
  }

  private mostrarAviso(texto: string, error: boolean): void {
    clearTimeout(this.temporizadorAviso);
    this.aviso.set({ texto, error });
    this.temporizadorAviso = setTimeout(() => this.aviso.set(null), 5000);
  }
}
