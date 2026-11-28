import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Pagina } from '../../core/respuestas';
import { Area } from '../areas/areas.service';
import { Editorial } from '../editoriales/editoriales.service';
import { Tipo } from '../tipos/tipos.service';

export interface EjemplarDigital {
  codt: number;
  titulo: string;
  autores: string;
  editorial: string;
  fechapub: string | null;
  area: string;
  tipo: string;
  docum: string | null;
}

export interface OpcionesCatalogo {
  areas: Area[];
  editoriales: Editorial[];
  tipos: Tipo[];
}

export interface FiltrosCatalogo {
  titulo: string;
  autor: string;
  coda: number;
  code: number;
  codtipo: number;
  pagina: number;
}

//P-Gestion Busquedas de Ejemplares Digitales y Visualizar un Ejemplar:
@Injectable({
  providedIn: 'root'
})
export class CatalogoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/catalogo`;

  //Última búsqueda, para volver
  ultimaBusqueda: FiltrosCatalogo | null = null;

  buscar(f: FiltrosCatalogo): Observable<Pagina<EjemplarDigital>> {
    const params = new HttpParams()
      .set('titulo', f.titulo).set('autor', f.autor).set('coda', f.coda)
      .set('code', f.code).set('codtipo', f.codtipo).set('pagina', f.pagina);
    return this.http.get<Pagina<EjemplarDigital>>(this.urlApi, { params });
  }

  opciones(): Observable<OpcionesCatalogo> {
    return this.http.get<OpcionesCatalogo>(`${this.urlApi}/opciones`);
  }

  ver(codt: number): Observable<EjemplarDigital> {
    return this.http.get<EjemplarDigital>(`${this.urlApi}/${codt}`);
  }

  urlDocumento(docum: string): string {
    return `${this.baseUrl}/documentos/${encodeURIComponent(docum)}`;
  }
}
