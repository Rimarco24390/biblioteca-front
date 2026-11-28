import { Inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AuthResponse {
  fecha: string;
  cedula: string | null;
  user: string;
  token: string;
  username: string;
}

interface DatosToken {
  sub: string;
  iat: number;
  exp: number;
}

//P-Autentificación:
@Injectable({
  providedIn: 'root'
})
export class Auth {
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlBase = `${this.baseUrl}/usuarios`;

  private readonly claveSesion = 'currentUser';

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) private platformId: object
  ) {}

  private get esNavegador(): boolean {
    return isPlatformBrowser(this.platformId);
  }

  login(login: string, passwd: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.urlBase}/login`, { login, passwd })
      .pipe(
        tap(respuesta => {
          if (this.esNavegador) {
            localStorage.setItem(this.claveSesion, JSON.stringify(respuesta));
            this.mostrarIngresoEnConsola(respuesta);
          }
        })
      );
  }

  logout(): void {
    if (this.esNavegador) {
      console.log('===== SESIÓN CERRADA =====');
      console.log('Usuario:', this.getSesion()?.username);
      console.log('Fecha de salida:', this.formatearFecha(new Date()));

      localStorage.removeItem(this.claveSesion);
    }
  }

  getSesion(): AuthResponse | null {
    if (!this.esNavegador) return null;
    try {
      const dato = localStorage.getItem(this.claveSesion);
      return dato ? JSON.parse(dato) as AuthResponse : null;
    } catch {
      return null;
    }
  }

  getToken(): string | null {
    return this.getSesion()?.token ?? null;
  }

  getLoginUsuario(): string {
    return this.getSesion()?.username || 'Invitado';
  }

  getNombreUsuario(): string {
    return this.getSesion()?.user || 'Invitado';
  }

  estaAutenticado(): boolean {
    const token = this.getToken();
    if (!token) return false;
    const datos = this.leerToken(token);
    return !!datos && datos.exp * 1000 > Date.now();
  }

  private leerToken(token: string): DatosToken | null {
    try {
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(base64)) as DatosToken;
    } catch {
      return null;
    }
  }

  private mostrarIngresoEnConsola(respuesta: AuthResponse): void {
    const datos = this.leerToken(respuesta.token);
    console.log('===== SESIÓN INICIADA =====');
    console.log('Respuesta del servidor:', respuesta);
    console.log('Fecha:', respuesta.fecha);
    console.log('Token:', respuesta.token);
    if (datos) {
      console.log('Hora de ingreso:', this.formatearFecha(new Date(datos.iat * 1000)));
      console.log('Expiración del token:', this.formatearFecha(new Date(datos.exp * 1000)));
    }
  }

  private formatearFecha(fecha: Date): string {
    return fecha.toLocaleString('es-ES', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  }
}
