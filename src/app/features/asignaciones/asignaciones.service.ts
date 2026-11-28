import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MensajeResponse, Pagina } from '../../core/respuestas';

export interface ItemIzquierda {
  id: string;
  nombre: string;
}

export interface ItemAsignacion {
  codigo: number;
  nombre: string;
  detalle: string | null;
  asignado: boolean;
}

export type TipoAsignacion = 'procesos' | 'menus' | 'roles';

//P-Asignar Procesos a un Menu, Menus a un Rol y Roles a un Usuario:
@Injectable({
  providedIn: 'root'
})
export class AsignacionesService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/asignaciones`;

  listaIzquierda(tipo: TipoAsignacion, filtro: string, pagina: number): Observable<Pagina<ItemIzquierda>> {
    const params = new HttpParams().set('filtro', filtro).set('pagina', pagina).set('estado', 1).set('tamano', 10);
    if (tipo === 'procesos') {
      return this.http.get<Pagina<{ codm: number; nombre: string }>>(`${this.baseUrl}/menus`, { params })
        .pipe(map(p => ({ ...p, contenido: p.contenido.map(m => ({ id: String(m.codm), nombre: m.nombre })) })));
    }
    if (tipo === 'menus') {
      return this.http.get<Pagina<{ codr: number; nombre: string }>>(`${this.baseUrl}/roles`, { params })
        .pipe(map(p => ({ ...p, contenido: p.contenido.map(r => ({ id: String(r.codr), nombre: r.nombre })) })));
    }
    return this.http.get<Pagina<{ login: string; nombre: string }>>(`${this.urlApi}/usuarios`, { params })
      .pipe(map(p => ({ ...p, contenido: p.contenido.map(u => ({ id: u.login, nombre: `${u.nombre} (${u.login})` })) })));
  }

  //modo: 0=todos, 1=asignados, 2=no asignados
  listaDerecha(tipo: TipoAsignacion, id: string, filtro: string, modo: number, pagina: number): Observable<Pagina<ItemAsignacion>> {
    const params = new HttpParams().set('filtro', filtro).set('modo', modo).set('pagina', pagina);
    return this.http.get<Pagina<ItemAsignacion>>(this.ruta(tipo, id), { params });
  }

  asignar(tipo: TipoAsignacion, id: string, codigo: number): Observable<MensajeResponse<boolean>> {
    return this.http.post<MensajeResponse<boolean>>(`${this.ruta(tipo, id)}/${codigo}`, {});
  }

  quitar(tipo: TipoAsignacion, id: string, codigo: number): Observable<MensajeResponse<boolean>> {
    return this.http.delete<MensajeResponse<boolean>>(`${this.ruta(tipo, id)}/${codigo}`);
  }

  private ruta(tipo: TipoAsignacion, id: string): string {
    const clave = encodeURIComponent(id);
    if (tipo === 'procesos') return `${this.urlApi}/menus/${clave}/procesos`;
    if (tipo === 'menus') return `${this.urlApi}/roles/${clave}/menus`;
    return `${this.urlApi}/usuarios/${clave}/roles`;
  }
}
