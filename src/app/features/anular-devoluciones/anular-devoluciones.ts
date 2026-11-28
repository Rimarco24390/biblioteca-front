import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Confirmacion } from '../../core/services/confirmacion';
import { mensajeDeError, Pagina } from '../../core/respuestas';
import { fechaCorta } from '../../core/fechas';
import { Paginador } from '../../shared/components/paginador/paginador';
import { DetalleDevolucion, Devolucion, DevolucionesService } from '../devoluciones/devoluciones.service';

//P-Anulacion de Devoluciones:
@Component({
  selector: 'app-anular-devoluciones',
  imports: [FormsModule, Paginador],
  templateUrl: './anular-devoluciones.html'
})
export class AnularDevoluciones implements OnInit {
  private readonly devolucionesService = inject(DevolucionesService);
  private readonly confirmacion = inject(Confirmacion);

  protected readonly fechaCorta = fechaCorta;

  desde = signal('');
  hasta = signal('');
  textoEstudiante = '';
  estudiante = signal('');
  estado = signal(1);
  numeroPagina = signal(0);

  pagina = signal<Pagina<Devolucion>>({ contenido: [], pagina: 0, totalPaginas: 0, totalElementos: 0 });
  cargando = signal(false);
  aviso = signal<{ texto: string; error: boolean } | null>(null);
  private temporizadorAviso: ReturnType<typeof setTimeout> | undefined;

  seleccionada = signal<Devolucion | null>(null);
  detalle = signal<DetalleDevolucion[]>([]);
  cargandoDetalle = signal(false);

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.devolucionesService.listar(this.desde(), this.hasta(), this.estudiante(), this.estado(), this.numeroPagina())
      .subscribe({
        next: (datos) => {
          if (datos.contenido.length === 0 && datos.pagina > 0) {
            this.numeroPagina.set(datos.pagina - 1);
            this.cargar();
            return;
          }
          this.pagina.set(datos);
          this.cargando.set(false);
          const elegida = this.seleccionada();
          if (elegida) {
            const actualizada = datos.contenido.find(d => d.codd === elegida.codd);
            if (actualizada) {
              this.seleccionada.set(actualizada);
            } else {
              this.seleccionada.set(null);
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

  elegir(d: Devolucion): void {
    this.seleccionada.set(d);
    this.cargandoDetalle.set(true);
    this.devolucionesService.detalle(d.codd).subscribe({
      next: (items) => {
        this.detalle.set(items);
        this.cargandoDetalle.set(false);
      },
      error: (err) => {
        this.mostrarAviso(mensajeDeError(err), true);
        this.cargandoDetalle.set(false);
      }
    });
  }

  //Los ejemplares vuelven a prestados
  async anular(d: Devolucion): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de anular la Devolución? Los ejemplares volverán a estar prestados.'))) return;
    try {
      const respuesta = await firstValueFrom(this.devolucionesService.anular(d.codd));
      this.mostrarAviso(respuesta.message, false);
      this.cargar();
    } catch (err) {
      this.mostrarAviso(mensajeDeError(err), true);
    }
  }

  private mostrarAviso(texto: string, error: boolean): void {
    clearTimeout(this.temporizadorAviso);
    this.aviso.set({ texto, error });
    this.temporizadorAviso = setTimeout(() => this.aviso.set(null), 5000);
  }
}
