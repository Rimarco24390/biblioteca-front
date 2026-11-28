import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      let mensaje: string;

      if (err.status === 0) {

        mensaje = 'No se pudo conectar con el servidor';
      } else {
        const cuerpo = err.error;
        mensaje = typeof cuerpo === 'string'
          ? cuerpo
          : cuerpo?.message ?? cuerpo?.error ?? err.message;
      }

      console.error(`Error ${err.status}: ${mensaje}`);

      return throwError(() => err);
    })
  );
};
