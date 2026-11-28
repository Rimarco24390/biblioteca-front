import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { mensajeDeError, Pagina } from '../../core/respuestas';
import { fechaCorta } from '../../core/fechas';
import { Paginador } from '../../shared/components/paginador/paginador';
import { CatalogoService, EjemplarDigital, OpcionesCatalogo } from './catalogo.service';

//P-Gestion Busquedas de Ejemplares Digitales:
@Component({
  selector: 'app-catalogo',
  imports: [FormsModule, RouterLink, Paginador],
  templateUrl: './catalogo.html',
  styleUrl: './catalogo.css'
})
export class Catalogo implements OnInit {
  private readonly catalogoService = inject(CatalogoService);

  protected readonly fechaCorta = fechaCorta;

  opciones = signal<OpcionesCatalogo>({ areas: [], editoriales: [], tipos: [] });

  titulo = '';
  autor = '';
  coda = 0;
  code = 0;
  codtipo = 0;
  numeroPagina = signal(0);

  pagina = signal<Pagina<EjemplarDigital>>({ contenido: [], pagina: 0, totalPaginas: 0, totalElementos: 0 });
  cargando = signal(false);
  error = signal('');
  buscado = signal(false);

  private readonly vacia: Pagina<EjemplarDigital> = { contenido: [], pagina: 0, totalPaginas: 0, totalElementos: 0 };

  //No lista nada hasta que el usuario busque
  ngOnInit(): void {
    this.catalogoService.opciones().subscribe({
      next: (op) => this.opciones.set(op),
      error: (err) => this.error.set(mensajeDeError(err))
    });

    const ultima = this.catalogoService.ultimaBusqueda;
    if (ultima) {
      this.titulo = ultima.titulo;
      this.autor = ultima.autor;
      this.coda = ultima.coda;
      this.code = ultima.code;
      this.codtipo = ultima.codtipo;
      this.numeroPagina.set(ultima.pagina);
      this.buscar();
    }
  }

  private hayCriterio(): boolean {
    return this.titulo.trim() !== '' || this.autor.trim() !== ''
      || Number(this.coda) > 0 || Number(this.code) > 0 || Number(this.codtipo) > 0;
  }

  buscar(): void {
    if (!this.hayCriterio()) {
      this.buscado.set(false);
      this.pagina.set(this.vacia);
      this.error.set('');
      this.catalogoService.ultimaBusqueda = null;
      return;
    }
    const filtros = {
      titulo: this.titulo.trim(), autor: this.autor.trim(),
      coda: Number(this.coda), code: Number(this.code), codtipo: Number(this.codtipo),
      pagina: this.numeroPagina()
    };
    this.catalogoService.ultimaBusqueda = filtros;
    this.buscado.set(true);
    this.cargando.set(true);
    this.error.set('');
    this.catalogoService.buscar(filtros).subscribe({
      next: (datos) => {
        this.pagina.set(datos);
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err));
        this.cargando.set(false);
      }
    });
  }

  nuevaBusqueda(): void {
    this.numeroPagina.set(0);
    this.buscar();
  }

  irAPagina(numero: number): void {
    this.numeroPagina.set(numero);
    this.buscar();
  }

  datos(e: EjemplarDigital): string {
    return [e.autores, e.editorial, e.fechapub ? fechaCorta(e.fechapub) : '', e.area, e.tipo]
      .filter(x => x)
      .join(', ');
  }
}
