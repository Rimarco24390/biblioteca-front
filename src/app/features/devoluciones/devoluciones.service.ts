import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MensajeResponse, Pagina } from '../../core/respuestas';
import { Prestamo } from '../prestamos/prestamos.service';

export interface Devolucion {
  codd: number;
  fecha: string;
  estado: number;
  codp: number;
  estudiante: string;
}

export interface DetalleDevolucion {
  codinv: number;
  titulo: string;
}

//P-Gestion Devoluciones y Anulacion de Devoluciones:
@Injectable({
  providedIn: 'root'
})
export class DevolucionesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/devoluciones`;

  //situacion: 1=prestados, 2=devueltos
  prestamos(desde: string, hasta: string, estudiante: string, nro: number, situacion: number, pagina: number): Observable<Pagina<Prestamo>> {
    let params = new HttpParams().set('estudiante', estudiante).set('nro', nro).set('situacion', situacion).set('pagina', pagina);
    if (desde) params = params.set('desde', desde);
    if (hasta) params = params.set('hasta', hasta);
    return this.http.get<Pagina<Prestamo>>(`${this.urlApi}/prestamos`, { params });
  }

  registrar(codp: number, ejemplares: number[]): Observable<MensajeResponse<DetalleDevolucion[]>> {
    return this.http.post<MensajeResponse<DetalleDevolucion[]>>(this.urlApi, { codp, ejemplares });
  }

  listar(desde: string, hasta: string, estudiante: string, estado: number, pagina: number): Observable<Pagina<Devolucion>> {
    let params = new HttpParams().set('estudiante', estudiante).set('estado', estado).set('pagina', pagina);
    if (desde) params = params.set('desde', desde);
    if (hasta) params = params.set('hasta', hasta);
    return this.http.get<Pagina<Devolucion>>(this.urlApi, { params });
  }

  detalle(codd: number): Observable<DetalleDevolucion[]> {
    return this.http.get<DetalleDevolucion[]>(`${this.urlApi}/${codd}/detalle`);
  }

  anular(codd: number): Observable<MensajeResponse<Devolucion>> {
    return this.http.put<MensajeResponse<Devolucion>>(`${this.urlApi}/${codd}/anular`, {});
  }
}
