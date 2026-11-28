import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

export interface MenuOpcion {
  nombre: string;
  ruta: string;
}

export interface MenuGrupo {
  nombre: string;
  opciones: MenuOpcion[];
  expandido: boolean;
}

//P-Conjunto de Menus:
@Component({
  selector: 'app-navbar',
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
  host: { '[class.abierto]': 'abierto' }
})
export class Navbar {

  @Input() logueado = false;

  @Input() abierto = false;

  @Input() grupos: MenuGrupo[] = [];

  @Input() cargandoMenu = false;

  @Output() opcionElegida = new EventEmitter<void>();

  toggleGrupo(grupo: MenuGrupo) {
    grupo.expandido = !grupo.expandido;
  }
}
