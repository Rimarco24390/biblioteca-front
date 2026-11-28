import { Component, EventEmitter, inject, Output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Confirmacion } from '../../../core/services/confirmacion';
import { mensajeDeError, PersonasService } from '../../../features/personas/personas.service';

const TIPOS_FOTO = ['image/jpeg', 'image/png'];
const MAX_FOTO = 2 * 1024 * 1024;

//P-Modificar Fotos:
@Component({
  selector: 'app-cambiar-foto',
  templateUrl: './cambiar-foto.html',
  styleUrl: './cambiar-foto.css'
})
export class CambiarFoto {
  private readonly personasService = inject(PersonasService);
  private readonly confirmacion = inject(Confirmacion);

  @Output() guardado = new EventEmitter<string>();
  @Output() cerrado = new EventEmitter<void>();

  nombreArchivo = signal('');
  vistaPrevia = signal<string | null>(null);
  error = signal('');
  guardando = signal(false);
  private archivo: File | null = null;

  elegir(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;
    this.error.set('');
    if (!archivo) return;

    if (!TIPOS_FOTO.includes(archivo.type)) {
      this.error.set('Solo se permiten fotos JPG o PNG.');
      input.value = '';
      return;
    }
    if (archivo.size > MAX_FOTO) {
      this.error.set('La foto no puede pesar más de 2 MB.');
      input.value = '';
      return;
    }
    this.archivo = archivo;
    this.nombreArchivo.set(archivo.name);
    this.vistaPrevia.set(URL.createObjectURL(archivo));
  }

  async modificar(): Promise<void> {
    this.error.set('');
    if (!this.archivo) {
      this.error.set('Debe seleccionar una foto con el botón Browse.');
      return;
    }
    if (!(await this.confirmacion.preguntar('¿Seguro de modificar su foto?'))) return;

    this.guardando.set(true);
    try {
      const respuesta = await firstValueFrom(this.personasService.subirMiFoto(this.archivo));
      this.guardado.emit(respuesta.message);
    } catch (err) {
      this.error.set(mensajeDeError(err));
    } finally {
      this.guardando.set(false);
    }
  }

  async cancelar(): Promise<void> {
    if (this.archivo && !(await this.confirmacion.preguntar('¿Desea cancelar? No se cambiará la foto.'))) {
      return;
    }
    this.cerrado.emit();
  }
}
