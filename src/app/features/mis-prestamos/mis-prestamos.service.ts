import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface MiPrestamo {
  codp: number;
  fecha: string;
  fini: string;
  ffin: string;
  tipopres: number;
  libros: number;
  pendientes: number;
}

export interface LibroPrestado {
  codinv: number;
  codt: number;
  titulo: string;
  estado: number;
}

//P-Mis Prestamos:
@Injectable({
  providedIn: 'root'
})
export class MisPrestamosService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/mis-prestamos`;

  listar(): Observable<MiPrestamo[]> {
    return this.http.get<MiPrestamo[]>(this.urlApi);
  }

  libros(codp: number): Observable<LibroPrestado[]> {
    return this.http.get<LibroPrestado[]>(`${this.urlApi}/${codp}`);
  }

  urlDocumento(docum: string): string {
    return `${this.baseUrl}/documentos/${encodeURIComponent(docum)}`;
  }
}
