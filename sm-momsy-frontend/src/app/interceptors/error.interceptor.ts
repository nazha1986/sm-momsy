// src/app/interceptors/error.interceptor.ts - AGGIORNATO
import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../services/toast.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const toastService = inject(ToastService);
  
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      console.error('HTTP Error:', error);
      
      switch (error.status) {
        case 401:
          toastService.error('Session expired. Please login again.', 'Authentication Error');
          localStorage.removeItem('sm_token');
          localStorage.removeItem('sm_refresh_token');
          localStorage.removeItem('sm_user');
          router.navigate(['/login']);
          break;
          
        case 403:
          router.navigate(['/403']);
          break;
          
        case 404:
          if (!isSilentError(req.url)) {
            toastService.error('Resource not found', 'Not Found');
          }
          break;
          
        case 422:
          if (error.error?.validationErrors) {
            const messages = error.error.validationErrors
              .map((ve: any) => ve.message)
              .join(', ');
            toastService.error(messages, 'Validation Error');
          } else {
            toastService.error(
              error.error?.message || 'Validation error',
              'Validation Error'
            );
          }
          break;
          
        case 429:
          toastService.error(
            'Too many requests. Please try again later.',
            'Rate Limit Exceeded'
          );
          break;
          
        case 500:
          toastService.error(
            'An internal server error occurred. Please try again later.',
            'Server Error'
          );
          break;
          
        case 503:
          router.navigate(['/503']);
          break;
          
        case 0:
          toastService.error(
            'Network error. Please check your connection.',
            'Connection Error'
          );
          break;
          
        default:
          const errorBody = error.error;
          // Verifico se si tratta di un errore di validazione (codice 3001 o semplicemente la presenza di validationErrors)
          if (errorBody?.validationErrors && Array.isArray(errorBody.validationErrors) && errorBody.validationErrors.length >0 && !isSilentError(req.url)) {
              
              // Iniziamo il messaggio con l'intestazione generica (e.g., "Validation failed")
              let fullMessage = '';

              // Mappiamo e concateniamo tutti i messaggi di validazione
              const validationDetails = errorBody.validationErrors
                  .map((validationError: any) => 
                      `${validationError.message}`
                  )
                  .join('<br>');

              fullMessage += validationDetails;

              // Mostra l'errore combinato
              toastService.error(fullMessage, errorBody.message ? `${errorBody.message}` : 'Validation Error');

          } else {
              // Gestione di tutti gli altri errori
              if (errorBody?.message && !isSilentError(req.url)) {
                  toastService.error(errorBody.message, 'Error');
              }
          }
      }
      
      return throwError(() => error);
    })
  );
};

function isSilentError(url: string): boolean {
  const silentUrls = ['/check-email', '/validate', '/logout'];
  return silentUrls.some(silentUrl => url.includes(silentUrl));
}