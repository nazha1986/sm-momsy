// src/app/services/progress.service.ts

import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

/**
 * Progress Service
 * 
 * Service per gestire progress bars e stati di caricamento nell'applicazione.
 * 
 * @example
 * constructor(private progressService: ProgressService) {}
 * 
 * // Aggiorna progress
 * this.progressService.updateProgress('upload', 75);
 * 
 * // Osserva progress
 * this.progressService.getProgress('upload').subscribe(value => {
 *   console.log('Upload progress:', value);
 * });
 */
@Injectable({
  providedIn: 'root'
})
export class ProgressService {
  private progressMap = new Map<string, BehaviorSubject<number>>();

  /**
   * Ottiene un Observable per un progress specifico
   */
  getProgress(key: string): Observable<number> {
    if (!this.progressMap.has(key)) {
      this.progressMap.set(key, new BehaviorSubject<number>(0));
    }
    return this.progressMap.get(key)!.asObservable();
  }

  /**
   * Aggiorna il valore di un progress
   */
  updateProgress(key: string, value: number): void {
    if (!this.progressMap.has(key)) {
      this.progressMap.set(key, new BehaviorSubject<number>(0));
    }
    this.progressMap.get(key)!.next(Math.max(0, Math.min(100, value)));
  }

  /**
   * Resetta un progress a 0
   */
  resetProgress(key: string): void {
    this.updateProgress(key, 0);
  }

  /**
   * Completa un progress (imposta a 100)
   */
  completeProgress(key: string): void {
    this.updateProgress(key, 100);
  }

  /**
   * Rimuove un progress dal tracking
   */
  removeProgress(key: string): void {
    if (this.progressMap.has(key)) {
      this.progressMap.get(key)!.complete();
      this.progressMap.delete(key);
    }
  }
}