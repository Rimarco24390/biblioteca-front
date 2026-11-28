export interface Pagina<T> {
  contenido: T[];
  pagina: number;
  totalPaginas: number;
  totalElementos: number;
}

export interface MensajeResponse<T> {
  message: string;
  data: T;
}

export function mensajeDeError(err: any, porDefecto = 'Ocurrió un error. Intente nuevamente.'): string {
  if (err?.status === 0) return 'No se pudo conectar con el servidor.';
  const cuerpo = err?.error;
  if (typeof cuerpo === 'string') {
    try { return JSON.parse(cuerpo)?.message ?? JSON.parse(cuerpo)?.error ?? porDefecto; } catch { return cuerpo || porDefecto; }
  }
  return cuerpo?.message ?? cuerpo?.error ?? porDefecto;
}
