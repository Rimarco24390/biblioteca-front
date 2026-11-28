import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MensajeResponse, Pagina } from '../../core/respuestas';
import { Area } from '../areas/areas.service';
import { Editorial } from '../editoriales/editoriales.service';
import { Tipo } from '../tipos/tipos.service';
import { Autor } from '../autores/autores.service';

export interface TipoDeTexto {
  codtipo: number;
  nombre: string;
  sw: number;
  docum: string | null;
}

export interface Texto {
  codt: number;
  titulo: string;
  resumen: string | null;
  isbn: string | null;
  edicion: number | null;
  fechapub: string | null;
  estado: number;
  coda: number;
  area: string;
  code: number;
  editorial: string;
  autores: { coda: number; nombre: string }[];
  tipos: TipoDeTexto[];
}

export interface TextoRequest {
  titulo: string;
  resumen: string | null;
  isbn: string | null;
  edicion: number | null;
  fechapub: string | null;
  coda: number;
  code: number;
  codtipo: number;
  autores: number[];
}

export interface OpcionesTexto {
  areas: Area[];
  editoriales: Editorial[];
  tipos: Tipo[];
  autores: Autor[];
}

export interface FiltrosTextos {
  filtro: string;
  code: number;
  coda: number;
  codtipo: number;
  estado: number;
  pagina: number;
  tamano?: number;
}

//P-Gestion Textos:
@Injectable({
  providedIn: 'root'
})
export class TextosService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.enlace_backend;
  private readonly urlApi = `${this.baseUrl}/textos`;

  listar(f: FiltrosTextos): Observable<Pagina<Texto>> {
    let params = new HttpParams()
      .set('filtro', f.filtro).set('code', f.code).set('coda', f.coda)
      .set('codtipo', f.codtipo).set('estado', f.estado).set('pagina', f.pagina);
    if (f.tamano) params = params.set('tamano', f.tamano);
    return this.http.get<Pagina<Texto>>(this.urlApi, { params });
  }

  opciones(): Observable<OpcionesTexto> {
    return this.http.get<OpcionesTexto>(`${this.urlApi}/opciones`);
  }

  obtener(codt: number): Observable<Texto> {
    return this.http.get<Texto>(`${this.urlApi}/${codt}`);
  }

  //Datos en JSON y el PDF como archivo
  crear(datos: TextoRequest, documento: File | null): Observable<MensajeResponse<Texto>> {
    return this.http.post<MensajeResponse<Texto>>(this.urlApi, this.formulario(datos, documento));
  }

  modificar(codt: number, datos: TextoRequest, documento: File | null): Observable<MensajeResponse<Texto>> {
    return this.http.put<MensajeResponse<Texto>>(`${this.urlApi}/${codt}`, this.formulario(datos, documento));
  }

  eliminar(codt: number): Observable<MensajeResponse<Texto>> {
    return this.http.put<MensajeResponse<Texto>>(`${this.urlApi}/${codt}/eliminar`, {});
  }

  habilitar(codt: number): Observable<MensajeResponse<Texto>> {
    return this.http.put<MensajeResponse<Texto>>(`${this.urlApi}/${codt}/habilitar`, {});
  }

  urlDocumento(docum: string): string {
    return `${this.baseUrl}/documentos/${encodeURIComponent(docum)}`;
  }

  private formulario(datos: TextoRequest, documento: File | null): FormData {
    const form = new FormData();
    form.append('datos', new Blob([JSON.stringify(datos)], { type: 'application/json' }));
    if (documento) form.append('documento', documento);
    return form;
  }
}
