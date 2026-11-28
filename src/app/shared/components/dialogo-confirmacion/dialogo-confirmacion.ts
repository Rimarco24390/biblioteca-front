import { Component, inject } from '@angular/core';
import { Confirmacion } from '../../../core/services/confirmacion';

//P-Ventana de Dialogo:
@Component({
  selector: 'app-dialogo-confirmacion',
  templateUrl: './dialogo-confirmacion.html',
  styleUrl: './dialogo-confirmacion.css'
})
export class DialogoConfirmacion {
  protected readonly confirmacion = inject(Confirmacion);
}
