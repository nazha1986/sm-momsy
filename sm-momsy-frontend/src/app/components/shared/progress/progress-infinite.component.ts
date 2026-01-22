// src/app/components/shared/progress/progress-infinite.component.ts

import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Progress Infinite Component
 * 
 * Componente per visualizzare un progress infinito/indeterminato.
 * 
 * @example
 * // Progress infinito base
 * <app-progress-infinite></app-progress-infinite>
 * 
 * @example
 * // Progress infinito con variante colore
 * <app-progress-infinite variant="success"></app-progress-infinite>
 * 
 * @example
 * // Progress infinito grande
 * <app-progress-infinite size="lg" variant="primary"></app-progress-infinite>
 */
@Component({
  selector: 'app-progress-infinite',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div [class]="infiniteClasses"></div>
  `,
  styleUrls: ['./progress-infinite.component.scss']
})
export class ProgressInfiniteComponent implements OnInit {
  /** Variante di colore */
  @Input() variant: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' = 'primary';

  /** Dimensione: 'sm' | 'md' | 'lg' */
  @Input() size: 'sm' | 'md' | 'lg' | '' = '';

  /** Classi CSS personalizzate */
  @Input() customClass: string = '';

  infiniteClasses: string = '';

  ngOnInit(): void {
    this.updateClasses();
  }

  ngOnChanges(): void {
    this.updateClasses();
  }

  private updateClasses(): void {
    const classList = ['progress-infinite'];
    
    if (this.variant) {
      classList.push(`progress-infinite--${this.variant}`);
    }
    
    if (this.size) {
      classList.push(`progress-infinite--${this.size}`);
    }
    
    if (this.customClass) {
      classList.push(this.customClass);
    }

    this.infiniteClasses = classList.join(' ');
  }
}