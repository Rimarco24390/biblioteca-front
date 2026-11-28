import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MensajeResponse, Pagina } from '../../core/respuestas';

export interface RolGestion {
  codr: number;
  nombre: string;
  estado: number;
}

//P-Gestion Roles:
@Injectable({
  providedIn: 'root'
})
export class RolesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/roles`;

  listar(filtro: string, estado: number, pagina: number, tamano?: number): Observable<Pagina<RolGestion>> {
    let params = new HttpParams().set('filtro', filtro).set('estado', estado).set('pagina', pagina);
    if (tamano) params = params.set('tamano', tamano);
    return this.http.get<Pagina<RolGestion>>(this.urlApi, { params });
  }

  crear(nombre: string): Observable<MensajeResponse<RolGestion>> {
    return this.http.post<MensajeResponse<RolGestion>>(this.urlApi, { nombre });
  }

  modificar(codr: number, nombre: string): Observable<MensajeResponse<RolGestion>> {
    return this.http.put<MensajeResponse<RolGestion>>(`${this.urlApi}/${codr}`, { nombre });
  }

  eliminar(codr: number): Observable<MensajeResponse<RolGestion>> {
    return this.http.put<MensajeResponse<RolGestion>>(`${this.urlApi}/${codr}/eliminar`, {});
  }

  habilitar(codr: number): Observable<MensajeResponse<RolGestion>> {
    return this.http.put<MensajeResponse<RolGestion>>(`${this.urlApi}/${codr}/habilitar`, {});
  }
}
