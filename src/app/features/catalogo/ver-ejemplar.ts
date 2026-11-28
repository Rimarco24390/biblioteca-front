import { Component, inject, OnInit, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { mensajeDeError } from '../../core/respuestas';
import { fechaCorta } from '../../core/fechas';
import { CatalogoService, EjemplarDigital } from './catalogo.service';

//P-Visualizar un Ejemplar:
@Component({
  selector: 'app-ver-ejemplar',
  imports: [RouterLink],
  templateUrl: './ver-ejemplar.html',
  styleUrl: './ver-ejemplar.css'
})
export class VerEjemplar implements OnInit {
  private readonly catalogoService = inject(CatalogoService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly codt = Number(inject(ActivatedRoute).snapshot.paramMap.get('codt'));

  protected readonly fechaCorta = fechaCorta;

  ejemplar = signal<EjemplarDigital | null>(null);
  documento = signal<SafeResourceUrl | null>(null);
  cargando = signal(true);
  error = signal('');

  ngOnInit(): void {
    this.catalogoService.ver(this.codt).subscribe({
      next: (e) => {
        this.ejemplar.set(e);
        this.documento.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.catalogoService.urlDocumento(e.docum!)));
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err));
        this.cargando.set(false);
      }
    });
  }
}
