import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface Rol {
  codr: number;
  nombre: string;
}

export interface Proceso {
  codp: number;
  nombre: string;
  enlace: string;
}

export interface Menu {
  codm: number;
  nombre: string;
  procesos: Proceso[];
}

//P-Estructura General del Sitio Web y Conjunto de Menus:
@Injectable({
  providedIn: 'root'
})
export class MenuService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;

  getRoles(login: string): Observable<Rol[]> {
    return this.http.get<Rol[]>(`${this.baseUrl}/usuarios/${encodeURIComponent(login)}/roles`);
  }

  getMenus(codr: number): Observable<Menu[]> {
    return this.http.get<Menu[]>(`${this.baseUrl}/roles/${codr}/menus`);
  }
}
