// src/app/services/toast.service.ts - UPDATED
import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface Toast {
  id: string;
  type: 'success' | 'danger' | 'warning' | 'info';
  title?: string;
  message: string;
  duration?: number;
  persistent?: boolean;
  action?: {
    text: string;
    callback: () => void;
  };
  icon?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private toastsSubject = new BehaviorSubject<Toast[]>([]);
  public toasts$ = this.toastsSubject.asObservable();

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  show(toast: Omit<Toast, 'id'>): string {
    const id = this.generateId();
    const newToast: Toast = {
      id,
      duration: toast.duration || 5000,
      persistent: toast.persistent || false,
      ...toast
    };

    const currentToasts = this.toastsSubject.value;
    this.toastsSubject.next([...currentToasts, newToast]);

    // Auto remove se non persistente
    if (!newToast.persistent && newToast.duration! > 0) {
      setTimeout(() => {
        this.remove(id);
      }, newToast.duration);
    }

    return id;
  }

  remove(id: string): void {
    const currentToasts = this.toastsSubject.value;
    const filteredToasts = currentToasts.filter(toast => toast.id !== id);
    this.toastsSubject.next(filteredToasts);
  }

  clear(): void {
    this.toastsSubject.next([]);
  }

  // ✅ NUOVO METODO: Clear solo toast di errore
  clearErrorToasts(): void {
    const currentToasts = this.toastsSubject.value;
    const filteredToasts = currentToasts.filter(toast => toast.type !== 'danger');
    this.toastsSubject.next(filteredToasts);
  }

  // ✅ NUOVO METODO: Clear toast per tipo
  clearByType(type: 'success' | 'danger' | 'warning' | 'info'): void {
    const currentToasts = this.toastsSubject.value;
    const filteredToasts = currentToasts.filter(toast => toast.type !== type);
    this.toastsSubject.next(filteredToasts);
  }

  // ✅ NUOVO METODO: Clear solo toast persistenti
  clearPersistent(): void {
    const currentToasts = this.toastsSubject.value;
    const filteredToasts = currentToasts.filter(toast => !toast.persistent);
    this.toastsSubject.next(filteredToasts);
  }

  // Metodi di convenience
  success(message: string, title?: string, duration: number = 5000): string {
    return this.show({
      type: 'success',
      title,
      message,
      duration,
      persistent: false,
      icon: 'check-circle'
    });
  }

  error(message: string, title?: string, persistent: boolean = true): string {
    return this.show({
      type: 'danger',
      title: title || 'Error',
      message,
      persistent,
      icon: 'x-circle'
    });
  }

  warning(message: string, title?: string, duration: number = 5000): string {
    return this.show({
      type: 'warning',
      title: title || 'Warning',
      message,
      duration,
      persistent: false,
      icon: 'alert-triangle'
    });
  }

  info(message: string, title?: string, duration: number = 5000): string {
    return this.show({
      type: 'info',
      title: title || 'Info',
      message,
      duration,
      persistent: false,
      icon: 'info'
    });
  }
}