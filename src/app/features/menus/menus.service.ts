import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MensajeResponse, Pagina } from '../../core/respuestas';

export interface MenuGestion {
  codm: number;
  nombre: string;
  estado: number;
}

//P-Gestion Menus:
@Injectable({
  providedIn: 'root'
})
export class MenusService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/menus`;

  listar(filtro: string, estado: number, pagina: number, tamano?: number): Observable<Pagina<MenuGestion>> {
    let params = new HttpParams().set('filtro', filtro).set('estado', estado).set('pagina', pagina);
    if (tamano) params = params.set('tamano', tamano);
    return this.http.get<Pagina<MenuGestion>>(this.urlApi, { params });
  }

  crear(nombre: string): Observable<MensajeResponse<MenuGestion>> {
    return this.http.post<MensajeResponse<MenuGestion>>(this.urlApi, { nombre });
  }

  modificar(codm: number, nombre: string): Observable<MensajeResponse<MenuGestion>> {
    return this.http.put<MensajeResponse<MenuGestion>>(`${this.urlApi}/${codm}`, { nombre });
  }

  eliminar(codm: number): Observable<MensajeResponse<MenuGestion>> {
    return this.http.put<MensajeResponse<MenuGestion>>(`${this.urlApi}/${codm}/eliminar`, {});
  }

  habilitar(codm: number): Observable<MensajeResponse<MenuGestion>> {
    return this.http.put<MensajeResponse<MenuGestion>>(`${this.urlApi}/${codm}/habilitar`, {});
  }
}
