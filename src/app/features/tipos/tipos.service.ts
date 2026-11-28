import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MensajeResponse, Pagina } from '../../core/respuestas';

export interface Tipo {
  codtipo: number;
  nombre: string;
  estado: number;
  sw: number;
}

//P-Gestion de Tipos:
@Injectable({
  providedIn: 'root'
})
export class TiposService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/tipos`;

  listar(filtro: string, estado: number, pagina: number): Observable<Pagina<Tipo>> {
    const params = new HttpParams().set('filtro', filtro).set('estado', estado).set('pagina', pagina);
    return this.http.get<Pagina<Tipo>>(this.urlApi, { params });
  }

  crear(nombre: string, sw: number): Observable<MensajeResponse<Tipo>> {
    return this.http.post<MensajeResponse<Tipo>>(this.urlApi, { nombre, sw });
  }

  modificar(codtipo: number, nombre: string, sw: number): Observable<MensajeResponse<Tipo>> {
    return this.http.put<MensajeResponse<Tipo>>(`${this.urlApi}/${codtipo}`, { nombre, sw });
  }

  eliminar(codtipo: number): Observable<MensajeResponse<Tipo>> {
    return this.http.put<MensajeResponse<Tipo>>(`${this.urlApi}/${codtipo}/eliminar`, {});
  }

  habilitar(codtipo: number): Observable<MensajeResponse<Tipo>> {
    return this.http.put<MensajeResponse<Tipo>>(`${this.urlApi}/${codtipo}/habilitar`, {});
  }
}
