import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { mensajeDeError } from '../../core/respuestas';
import { fechaCorta, hoyIso } from '../../core/fechas';
import { tipoPrestamo } from '../prestamos/prestamos.service';
import { Texto, TextosService } from '../textos/textos.service';
import { LibroPrestado, MiPrestamo, MisPrestamosService } from './mis-prestamos.service';

type Filtro = 'todos' | 'pendientes' | 'devueltos';

//P-Mis Prestamos:
@Component({
  selector: 'app-mis-prestamos',
  templateUrl: './mis-prestamos.html',
  styleUrl: './mis-prestamos.css'
})
export class MisPrestamos implements OnInit {
  private readonly misPrestamosService = inject(MisPrestamosService);
  private readonly textosService = inject(TextosService);

  protected readonly fechaCorta = fechaCorta;
  protected readonly tipoPrestamo = tipoPrestamo;
  private readonly hoy = hoyIso();

  prestamos = signal<MiPrestamo[]>([]);
  cargando = signal(false);
  error = signal('');
  filtro = signal<Filtro>('todos');

  visibles = computed(() => {
    const f = this.filtro();
    return this.prestamos().filter(p =>
      f === 'todos' || (f === 'pendientes' ? p.pendientes > 0 : p.pendientes === 0));
  });

  //Modal del préstamo
  prestamo = signal<MiPrestamo | null>(null);
  libros = signal<LibroPrestado[]>([]);
  cargandoLibros = signal(false);
  errorLibros = signal('');

  //Modal del libro
  libroAbierto = signal<LibroPrestado | null>(null);
  libro = signal<Texto | null>(null);
  errorLibro = signal('');

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.misPrestamosService.listar().subscribe({
      next: (lista) => {
        this.prestamos.set(lista);
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err, 'No se pudieron cargar sus préstamos.'));
        this.cargando.set(false);
      }
    });
  }

  vencido(p: MiPrestamo): boolean {
    return p.pendientes > 0 && p.ffin < this.hoy;
  }

  avance(p: MiPrestamo): number {
    return p.libros === 0 ? 0 : Math.round(((p.libros - p.pendientes) / p.libros) * 100);
  }

  verPrestamo(p: MiPrestamo): void {
    this.prestamo.set(p);
    this.libros.set([]);
    this.errorLibros.set('');
    this.cargandoLibros.set(true);
    this.misPrestamosService.libros(p.codp).subscribe({
      next: (lista) => {
        this.libros.set(lista);
        this.cargandoLibros.set(false);
      },
      error: (err) => {
        this.errorLibros.set(mensajeDeError(err, 'No se pudieron cargar los libros.'));
        this.cargandoLibros.set(false);
      }
    });
  }

  verLibro(l: LibroPrestado): void {
    this.libroAbierto.set(l);
    this.libro.set(null);
    this.errorLibro.set('');
    this.textosService.obtener(l.codt).subscribe({
      next: (t) => this.libro.set(t),
      error: (err) => this.errorLibro.set(mensajeDeError(err, 'No se pudieron cargar los datos del libro.'))
    });
  }

  cerrarLibro(): void {
    this.libroAbierto.set(null);
    this.libro.set(null);
  }

  autores(t: Texto): string {
    return t.autores.map(a => a.nombre).join(', ') || '—';
  }

  tipos(t: Texto): string {
    return t.tipos.map(tp => tp.nombre).join(', ') || '—';
  }

  documento(t: Texto): string | null {
    const conDoc = t.tipos.find(tp => tp.sw === 1 && tp.docum);
    return conDoc ? this.misPrestamosService.urlDocumento(conDoc.docum!) : null;
  }
}
