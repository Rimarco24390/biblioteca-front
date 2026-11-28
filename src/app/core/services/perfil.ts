import { inject, Injectable, signal } from '@angular/core';
import { PersonasService } from '../../features/personas/personas.service';

//P-Conectarse o Desconectarse del Sistema:
@Injectable({
  providedIn: 'root'
})
export class Perfil {
  private readonly personasService = inject(PersonasService);

  readonly foto = signal<string | null>(null);

  cargar(): void {
    this.personasService.miPerfil().subscribe({
      next: (p) => this.foto.set(p.foto),
      error: () => this.foto.set(null)
    });
  }

  limpiar(): void {
    this.foto.set(null);
  }
}
