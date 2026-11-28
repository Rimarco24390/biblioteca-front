import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

//En construcción
@Component({
  selector: 'app-en-construccion',
  templateUrl: './en-construccion.html',
  styleUrl: './en-construccion.css'
})
export class EnConstruccion {

  titulo = inject(ActivatedRoute).snapshot.data['titulo'] ?? 'Opción';
}
