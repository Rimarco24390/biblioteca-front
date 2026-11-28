import { Injectable, signal } from '@angular/core';

//P-Ventana de Dialogo:
@Injectable({
  providedIn: 'root'
})
export class Confirmacion {

  readonly pregunta = signal<string | null>(null);

  private responder: ((acepto: boolean) => void) | null = null;

  preguntar(texto: string): Promise<boolean> {

    this.responder?.(false);

    this.pregunta.set(texto);
    return new Promise<boolean>(resolve => {
      this.responder = resolve;
    });
  }

  responderCon(acepto: boolean): void {
    const responder = this.responder;
    this.responder = null;
    this.pregunta.set(null);
    responder?.(acepto);
  }
}
