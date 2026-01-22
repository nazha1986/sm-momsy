// src/app/interceptors/auth.interceptor.ts - NUOVO FILE
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('sm_token');
  
  // Applica modifiche solo alle richieste verso il backend
  if (req.url.startsWith(environment.beServerPrefix)) {
    req = req.clone({
      setHeaders: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    });
  }
  
  return next(req);
};