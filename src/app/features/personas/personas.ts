import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Confirmacion } from '../../core/services/confirmacion';
import { Perfil } from '../../core/services/perfil';
import { urlFoto } from '../../core/foto-url';
import { FiltrosPersonas, mensajeDeError, Pagina, Persona, PersonasService } from './personas.service';
import { PersonaForm } from './persona-form/persona-form';
import { AccesoForm } from './acceso-form/acceso-form';
import { PersonaVer } from './persona-ver/persona-ver';

//P-Gestion Usuarios:
@Component({
  selector: 'app-personas',
  imports: [FormsModule, PersonaForm, AccesoForm, PersonaVer],
  templateUrl: './personas.html',
  styleUrl: './personas.css'
})
export class Personas implements OnInit {
  private readonly personasService = inject(PersonasService);
  private readonly confirmacion = inject(Confirmacion);
  private readonly perfil = inject(Perfil);

  protected readonly urlFoto = urlFoto;

  textoFiltro = '';
  filtros = signal<FiltrosPersonas>({ filtro: '', estado: 1, tipo: '', pagina: 0 });

  pagina = signal<Pagina<Persona>>({ contenido: [], pagina: 0, totalPaginas: 0, totalElementos: 0 });
  cargando = signal(false);
  aviso = signal<{ texto: string; error: boolean } | null>(null);
  private temporizadorAviso: ReturnType<typeof setTimeout> | undefined;

  formCodper = signal<number | null | undefined>(undefined);
  accesoPersona = signal<Persona | null>(null);
  verPersona = signal<Persona | null>(null);

  totalPaginas = computed(() => Math.max(1, this.pagina().totalPaginas));

  numerosPagina = computed(() => {
    const total = this.totalPaginas();
    const actual = this.pagina().pagina;
    const desde = Math.max(0, Math.min(actual - 3, total - 7));
    const hasta = Math.min(total, desde + 7);
    return Array.from({ length: hasta - desde }, (_, i) => desde + i);
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.personasService.listar(this.filtros()).subscribe({
      next: (datos) => {

        if (datos.contenido.length === 0 && datos.pagina > 0) {
          this.filtros.update(f => ({ ...f, pagina: f.pagina - 1 }));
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
    this.filtros.update(f => ({ ...f, filtro: this.textoFiltro.trim(), pagina: 0 }));
    this.cargar();
  }

  cambiarEstado(estado: number): void {
    this.filtros.update(f => ({ ...f, estado, pagina: 0 }));
    this.cargar();
  }

  cambiarTipo(tipo: string): void {
    this.filtros.update(f => ({ ...f, tipo, pagina: 0 }));
    this.cargar();
  }

  irAPagina(numero: number): void {
    if (numero < 0 || numero >= this.totalPaginas() || numero === this.pagina().pagina) return;
    this.filtros.update(f => ({ ...f, pagina: numero }));
    this.cargar();
  }

  apellidosYNombres(p: Persona): string {
    const apellidos = [p.ap, p.am].filter(x => x && x.trim()).join(' ');
    return apellidos ? `${apellidos}, ${p.nombre}` : p.nombre;
  }

  async eliminar(p: Persona): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Eliminar Datos de la Persona?'))) return;
    this.ejecutar(this.personasService.eliminar(p.codper));
  }

  async habilitar(p: Persona): Promise<void> {
    if (!(await this.confirmacion.preguntar('¿Seguro de Habilitar a la Persona?'))) return;
    this.ejecutar(this.personasService.habilitar(p.codper));
  }

  private async ejecutar(peticion: ReturnType<PersonasService['eliminar']>): Promise<void> {
    try {
      const respuesta = await firstValueFrom(peticion);
      this.mostrarAviso(respuesta.message, false);
      this.cargar();
    } catch (err) {
      this.mostrarAviso(mensajeDeError(err), true);
    }
  }

  abrirNuevo(): void { this.formCodper.set(null); }
  abrirModificar(p: Persona): void { this.formCodper.set(p.codper); }
  abrirAcceso(p: Persona): void { this.accesoPersona.set(p); }
  abrirVer(p: Persona): void { this.verPersona.set(p); }

  alGuardar(mensaje: string): void {
    this.formCodper.set(undefined);
    this.accesoPersona.set(null);
    this.mostrarAviso(mensaje, false);
    this.cargar();
    this.perfil.cargar();
  }

  private mostrarAviso(texto: string, error: boolean): void {
    clearTimeout(this.temporizadorAviso);
    this.aviso.set({ texto, error });
    this.temporizadorAviso = setTimeout(() => this.aviso.set(null), 5000);
  }
}
