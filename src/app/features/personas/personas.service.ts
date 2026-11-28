import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MensajeResponse, Pagina } from '../../core/respuestas';

export type { MensajeResponse, Pagina } from '../../core/respuestas';
export { mensajeDeError } from '../../core/respuestas';

export interface Persona {
  codper: number;
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string;
  estado: number;
  tipoper: string;
  foto: string | null;
  ci: number | null;
  telefonos: string[];
  login: string | null;
}

export interface PersonaRequest {
  ci: number;
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string;
  tipoper: string;
  telefonos: string[];
}

export interface FiltrosPersonas {
  filtro: string;
  estado: number;
  tipo: string;
  pagina: number;
}

//P-Gestion Usuarios:
@Injectable({
  providedIn: 'root'
})
export class PersonasService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/personas`;

  listar(f: FiltrosPersonas): Observable<Pagina<Persona>> {
    const params = new HttpParams()
      .set('filtro', f.filtro)
      .set('estado', f.estado)
      .set('tipo', f.tipo)
      .set('pagina', f.pagina);
    return this.http.get<Pagina<Persona>>(this.urlApi, { params });
  }

  obtener(codper: number): Observable<Persona> {
    return this.http.get<Persona>(`${this.urlApi}/${codper}`);
  }

  crear(persona: PersonaRequest): Observable<MensajeResponse<Persona>> {
    return this.http.post<MensajeResponse<Persona>>(this.urlApi, persona);
  }

  modificar(codper: number, persona: PersonaRequest): Observable<MensajeResponse<Persona>> {
    return this.http.put<MensajeResponse<Persona>>(`${this.urlApi}/${codper}`, persona);
  }

  eliminar(codper: number): Observable<MensajeResponse<Persona>> {
    return this.http.put<MensajeResponse<Persona>>(`${this.urlApi}/${codper}/eliminar`, {});
  }

  habilitar(codper: number): Observable<MensajeResponse<Persona>> {
    return this.http.put<MensajeResponse<Persona>>(`${this.urlApi}/${codper}/habilitar`, {});
  }

  subirFoto(codper: number, archivo: File): Observable<MensajeResponse<Persona>> {
    const datos = new FormData();
    datos.append('foto', archivo);
    return this.http.post<MensajeResponse<Persona>>(`${this.urlApi}/${codper}/foto`, datos);
  }

  miPerfil(): Observable<Persona> {
    return this.http.get<Persona>(`${this.urlApi}/mi-perfil`);
  }

  subirMiFoto(archivo: File): Observable<MensajeResponse<Persona>> {
    const datos = new FormData();
    datos.append('foto', archivo);
    return this.http.post<MensajeResponse<Persona>>(`${this.urlApi}/mi-perfil/foto`, datos);
  }

  asignarAcceso(codper: number, login: string, passwd: string): Observable<MensajeResponse<string>> {
    return this.http.post<MensajeResponse<string>>(`${this.baseUrl}/usuarios`, { codper, login, passwd });
  }

  cambiarPassword(login: string, passwd: string): Observable<MensajeResponse<string>> {
    return this.http.put<MensajeResponse<string>>(`${this.baseUrl}/usuarios/${encodeURIComponent(login)}/password`, { passwd });
  }
}
