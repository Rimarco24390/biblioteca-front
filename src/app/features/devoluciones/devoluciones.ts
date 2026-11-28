import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Confirmacion } from '../../core/services/confirmacion';
import { mensajeDeError, Pagina } from '../../core/respuestas';
import { fechaCorta } from '../../core/fechas';
import { Paginador } from '../../shared/components/paginador/paginador';
import { DetallePrestamo, Prestamo, PrestamosService, tipoPrestamo } from '../prestamos/prestamos.service';
import { DevolucionesService } from './devoluciones.service';

//P-Gestion Devoluciones:
@Component({
  selector: 'app-devoluciones',
  imports: [FormsModule, Paginador],
  templateUrl: './devoluciones.html'
})
export class Devoluciones implements OnInit {
  private readonly devolucionesService = inject(DevolucionesService);
  private readonly prestamosService = inject(PrestamosService);
  private readonly confirmacion = inject(Confirmacion);

  protected readonly fechaCorta = fechaCorta;
  protected readonly tipoPrestamo = tipoPrestamo;

  desde = signal('');
  hasta = signal('');
  textoEstudiante = '';
  estudiante = signal('');
  textoNro = '';
  nro = signal(0);
  //1=Prestados, 2=Devueltos
  situacion = signal(1);
  numeroPagina = signal(0);

  pagina = signal<Pagina<Prestamo>>({ contenido: [], pagina: 0, totalPaginas: 0, totalElementos: 0 });
  cargando = signal(false);
  aviso = signal<{ texto: string; error: boolean } | null>(null);
  private temporizadorAviso: ReturnType<typeof setTimeout> | undefined;

  seleccionado = signal<Prestamo | null>(null);
  detalle = signal<DetallePrestamo[]>([]);
  cargandoDetalle = signal(false);
  marcados = signal<Set<number>>(new Set());
  guardando = signal(false);

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.devolucionesService.prestamos(this.desde(), this.hasta(), this.estudiante(), this.nro(), this.situacion(), this.numeroPagina())
      .subscribe({
        next: (datos) => {
          if (datos.contenido.length === 0 && datos.pagina > 0) {
            this.numeroPagina.set(datos.pagina - 1);
            this.cargar();
            return;
          }
          this.pagina.set(datos);
          this.cargando.set(false);
          const elegido = this.seleccionado();
          if (elegido && !datos.contenido.some(p => p.codp === elegido.codp)) {
            this.seleccionado.set(null);
            this.detalle.set([]);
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
    const nro = Number(this.textoNro);
    this.nro.set(Number.isInteger(nro) && nro > 0 ? nro : 0);
    this.numeroPagina.set(0);
    this.cargar();
  }

  cambiarSituacion(situacion: number): void {
    this.situacion.set(situacion);
    this.numeroPagina.set(0);
    this.seleccionado.set(null);
    this.detalle.set([]);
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
    this.marcados.set(new Set());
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

  marcar(codinv: number, marcado: boolean): void {
    const nuevos = new Set(this.marcados());
    if (marcado) nuevos.add(codinv); else nuevos.delete(codinv);
    this.marcados.set(nuevos);
  }

  //Guarda MDEVOL, DDEVOL y estado de DPRESTAMO
  async guardarDevolucion(): Promise<void> {
    const p = this.seleccionado();
    if (!p || this.marcados().size === 0) return;
    if (!(await this.confirmacion.preguntar('¿Seguro de guardar la devolución de los ejemplares marcados?'))) return;

    this.guardando.set(true);
    try {
      const respuesta = await firstValueFrom(this.devolucionesService.registrar(p.codp, [...this.marcados()]));
      this.mostrarAviso(respuesta.message, false);
      this.cargarDetalle();
      this.cargar();
    } catch (err) {
      this.mostrarAviso(mensajeDeError(err), true);
    } finally {
      this.guardando.set(false);
    }
  }

  private mostrarAviso(texto: string, error: boolean): void {
    clearTimeout(this.temporizadorAviso);
    this.aviso.set({ texto, error });
    this.temporizadorAviso = setTimeout(() => this.aviso.set(null), 5000);
  }
}
