import { environment } from '../../environments/environment';

export function urlFoto(foto: string | null | undefined): string {
  return foto && foto.trim() ? `${environment.enlace_backend}/fotos/${encodeURIComponent(foto.trim())}` : 'default.png';
}
