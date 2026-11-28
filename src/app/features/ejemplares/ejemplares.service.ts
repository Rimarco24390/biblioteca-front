import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MensajeResponse, Pagina } from '../../core/respuestas';

export interface Ejemplar {
  codinv: number;
  disponible: number;
  estado: number;
  codt: number;
}

export interface EjemplarLibre {
  codinv: number;
  titulo: string;
}

//P-Gestion de Ejemplares:
@Injectable({
  providedIn: 'root'
})
export class EjemplaresService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/ejemplares`;

  listar(codt: number, estado: number, pagina: number): Observable<Pagina<Ejemplar>> {
    const params = new HttpParams().set('codt', codt).set('estado', estado).set('pagina', pagina);
    return this.http.get<Pagina<Ejemplar>>(this.urlApi, { params });
  }

  libres(): Observable<EjemplarLibre[]> {
    return this.http.get<EjemplarLibre[]>(`${this.urlApi}/libres`);
  }

  crear(codt: number, codinv: number): Observable<MensajeResponse<Ejemplar>> {
    return this.http.post<MensajeResponse<Ejemplar>>(this.urlApi, { codt, codinv });
  }

  modificar(anterior: number, nuevo: number): Observable<MensajeResponse<Ejemplar>> {
    return this.http.put<MensajeResponse<Ejemplar>>(`${this.urlApi}/${anterior}`, { codinv: nuevo });
  }

  eliminar(codinv: number): Observable<MensajeResponse<Ejemplar>> {
    return this.http.put<MensajeResponse<Ejemplar>>(`${this.urlApi}/${codinv}/eliminar`, {});
  }

  habilitar(codinv: number): Observable<MensajeResponse<Ejemplar>> {
    return this.http.put<MensajeResponse<Ejemplar>>(`${this.urlApi}/${codinv}/habilitar`, {});
  }
}
