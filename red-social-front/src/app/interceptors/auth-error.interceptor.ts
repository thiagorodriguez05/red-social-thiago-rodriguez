
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 403) {
        const mensaje = error.error?.message;

        if (
          typeof mensaje === 'string' &&
          mensaje.toLowerCase().includes('cuenta está deshabilitada')
        ) {
          authService.logout();
          router.navigate(['/login']);
        }
      }

      return throwError(() => error);
    }),
  );
};
