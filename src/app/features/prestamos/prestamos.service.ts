import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MensajeResponse, Pagina } from '../../core/respuestas';

export interface Prestamo {
  codp: number;
  fecha: string;
  fini: string;
  ffin: string;
  tipopres: number;
  estado: number;
  ci: number;
  estudiante: string;
}

export interface DetallePrestamo {
  codinv: number;
  titulo: string;
  estado: number;
}

export interface Estudiante {
  ci: number;
  nombre: string;
}

export interface Comprobante {
  prestamo: Prestamo;
  registradoPor: string;
  detalle: DetallePrestamo[];
}

export interface PrestamoRequest {
  fecha: string;
  fini: string;
  ffin: string;
  tipopres: number;
  ci: number;
  ejemplares: number[];
}

export interface FiltrosPrestamos {
  desde: string;
  hasta: string;
  estudiante: string;
  estado: number;
  pagina: number;
}

//P-Gestion Prestamos de Ejemplares:
@Injectable({
  providedIn: 'root'
})
export class PrestamosService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/prestamos`;

  listar(f: FiltrosPrestamos): Observable<Pagina<Prestamo>> {
    let params = new HttpParams().set('estudiante', f.estudiante).set('estado', f.estado).set('pagina', f.pagina);
    if (f.desde) params = params.set('desde', f.desde);
    if (f.hasta) params = params.set('hasta', f.hasta);
    return this.http.get<Pagina<Prestamo>>(this.urlApi, { params });
  }

  detalle(codp: number): Observable<DetallePrestamo[]> {
    return this.http.get<DetallePrestamo[]>(`${this.urlApi}/${codp}/detalle`);
  }

  comprobante(codp: number): Observable<Comprobante> {
    return this.http.get<Comprobante>(`${this.urlApi}/${codp}`);
  }

  estudiantes(): Observable<Estudiante[]> {
    return this.http.get<Estudiante[]>(`${this.urlApi}/estudiantes`);
  }

  crear(datos: PrestamoRequest): Observable<MensajeResponse<Comprobante>> {
    return this.http.post<MensajeResponse<Comprobante>>(this.urlApi, datos);
  }

  eliminar(codp: number): Observable<MensajeResponse<Prestamo>> {
    return this.http.put<MensajeResponse<Prestamo>>(`${this.urlApi}/${codp}/eliminar`, {});
  }
}

//1=Domicilio, 2=Sala
export function tipoPrestamo(tipopres: number): string {
  return tipopres === 2 ? 'En Sala' : 'Domicilio';
}
