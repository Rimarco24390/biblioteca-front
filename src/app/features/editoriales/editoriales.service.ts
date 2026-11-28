import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MensajeResponse, Pagina } from '../../core/respuestas';

export interface Editorial {
  code: number;
  nombre: string;
  estado: number;
}

//P-Gestion Editoriales:
@Injectable({
  providedIn: 'root'
})
export class EditorialesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/editoriales`;

  listar(filtro: string, estado: number, pagina: number): Observable<Pagina<Editorial>> {
    const params = new HttpParams().set('filtro', filtro).set('estado', estado).set('pagina', pagina);
    return this.http.get<Pagina<Editorial>>(this.urlApi, { params });
  }

  crear(nombre: string): Observable<MensajeResponse<Editorial>> {
    return this.http.post<MensajeResponse<Editorial>>(this.urlApi, { nombre });
  }

  modificar(code: number, nombre: string): Observable<MensajeResponse<Editorial>> {
    return this.http.put<MensajeResponse<Editorial>>(`${this.urlApi}/${code}`, { nombre });
  }

  eliminar(code: number): Observable<MensajeResponse<Editorial>> {
    return this.http.put<MensajeResponse<Editorial>>(`${this.urlApi}/${code}/eliminar`, {});
  }

  habilitar(code: number): Observable<MensajeResponse<Editorial>> {
    return this.http.put<MensajeResponse<Editorial>>(`${this.urlApi}/${code}/habilitar`, {});
  }
}
