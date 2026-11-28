import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MensajeResponse, Pagina } from '../../core/respuestas';

export interface Area {
  coda: number;
  nombre: string;
  estado: number;
}

//P-Gestion Areas:
@Injectable({
  providedIn: 'root'
})
export class AreasService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/areas`;

  listar(filtro: string, estado: number, pagina: number): Observable<Pagina<Area>> {
    const params = new HttpParams().set('filtro', filtro).set('estado', estado).set('pagina', pagina);
    return this.http.get<Pagina<Area>>(this.urlApi, { params });
  }

  crear(nombre: string): Observable<MensajeResponse<Area>> {
    return this.http.post<MensajeResponse<Area>>(this.urlApi, { nombre });
  }

  modificar(coda: number, nombre: string): Observable<MensajeResponse<Area>> {
    return this.http.put<MensajeResponse<Area>>(`${this.urlApi}/${coda}`, { nombre });
  }

  eliminar(coda: number): Observable<MensajeResponse<Area>> {
    return this.http.put<MensajeResponse<Area>>(`${this.urlApi}/${coda}/eliminar`, {});
  }

  habilitar(coda: number): Observable<MensajeResponse<Area>> {
    return this.http.put<MensajeResponse<Area>>(`${this.urlApi}/${coda}/habilitar`, {});
  }
}
