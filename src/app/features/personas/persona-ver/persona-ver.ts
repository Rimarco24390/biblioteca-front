import { Component, EventEmitter, Input, Output } from '@angular/core';
import { urlFoto } from '../../../core/foto-url';
import { Persona } from '../personas.service';

//Ver / imprimir persona
@Component({
  selector: 'app-persona-ver',
  templateUrl: './persona-ver.html',
  styleUrl: './persona-ver.css'
})
export class PersonaVer {
  @Input({ required: true }) persona!: Persona;
  @Output() cerrado = new EventEmitter<void>();

  protected readonly urlFoto = urlFoto;

  get nombreCompleto() {
    return [this.persona.nombre, this.persona.ap, this.persona.am].filter(x => x && x.trim()).join(' ');
  }

  imprimir(): void {
    window.print();
  }
}
