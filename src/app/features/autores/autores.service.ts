import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MensajeResponse, Pagina } from '../../core/respuestas';

export interface Autor {
  coda: number;
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string | null;
  estado: number;
}

export interface AutorRequest {
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string;
}

//P-Gestion Autores:
@Injectable({
  providedIn: 'root'
})
export class AutoresService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/autores`;

  listar(filtro: string, estado: number, pagina: number): Observable<Pagina<Autor>> {
    const params = new HttpParams().set('filtro', filtro).set('estado', estado).set('pagina', pagina);
    return this.http.get<Pagina<Autor>>(this.urlApi, { params });
  }

  crear(autor: AutorRequest): Observable<MensajeResponse<Autor>> {
    return this.http.post<MensajeResponse<Autor>>(this.urlApi, autor);
  }

  modificar(coda: number, autor: AutorRequest): Observable<MensajeResponse<Autor>> {
    return this.http.put<MensajeResponse<Autor>>(`${this.urlApi}/${coda}`, autor);
  }

  eliminar(coda: number): Observable<MensajeResponse<Autor>> {
    return this.http.put<MensajeResponse<Autor>>(`${this.urlApi}/${coda}/eliminar`, {});
  }

  habilitar(coda: number): Observable<MensajeResponse<Autor>> {
    return this.http.put<MensajeResponse<Autor>>(`${this.urlApi}/${coda}/habilitar`, {});
  }
}
