// src/app/components/shared/progress/progress-circular.component.ts

import { Component, Input, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Progress Circular Component
 * 
 * Componente per visualizzare progress circolari.
 * 
 * @example
 * // Progress circolare base
 * <app-progress-circular [value]="75"></app-progress-circular>
 * 
 * @example
 * // Progress circolare con label personalizzata
 * <app-progress-circular 
 *   [value]="65" 
 *   variant="success"
 *   label="CPU">
 * </app-progress-circular>
 * 
 * @example
 * // Progress circolare grande
 * <app-progress-circular 
 *   [value]="90" 
 *   size="lg"
 *   variant="danger"
 *   label="Memoria">
 * </app-progress-circular>
 */
@Component({
  selector: 'app-progress-circular',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div [class]="circularClasses" [attr.data-progress]="value">
      <svg class="progress-circle__svg" [attr.viewBox]="viewBox">
        <circle 
          class="progress-circle__bg" 
          [attr.cx]="center" 
          [attr.cy]="center" 
          [attr.r]="radius"
          [attr.stroke-width]="strokeWidth">
        </circle>
        <circle 
          class="progress-circle__path" 
          [attr.cx]="center" 
          [attr.cy]="center" 
          [attr.r]="radius"
          [attr.stroke-width]="strokeWidth"
          [attr.stroke-dasharray]="circumference"
          [attr.stroke-dashoffset]="dashOffset"
          [style.transition]="'stroke-dashoffset 0.5s ease-in-out'">
        </circle>
      </svg>
      <div class="progress-circle__text">
        <div class="progress-circle__text-value">{{ value }}%</div>
        <div class="progress-circle__text-label" *ngIf="label">{{ label }}</div>
      </div>
    </div>
  `,
  styleUrls: ['./progress-circular.component.scss']
})
export class ProgressCircularComponent implements OnInit, OnChanges {
  /** Valore percentuale (0-100) */
  @Input() value: number = 0;

  /** Variante di colore */
  @Input() variant: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' = 'primary';

  /** Dimensione: 'sm' | 'md' | 'lg' */
  @Input() size: 'sm' | 'md' | 'lg' | '' = '';

  /** Label sotto il valore */
  @Input() label: string = '';

  /** Classi CSS personalizzate */
  @Input() customClass: string = '';

  // Proprietà calcolate per il cerchio SVG
  center: number = 50;
  radius: number = 40;
  strokeWidth: number = 4;
  circumference: number = 0;
  dashOffset: number = 0;
  viewBox: string = '0 0 100 100';
  circularClasses: string = '';

  ngOnInit(): void {
    this.calculateCircle();
    this.updateClasses();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['value']) {
      this.calculateDashOffset();
    }
    if (changes['size']) {
      this.calculateCircle();
    }
    this.updateClasses();
  }

  private calculateCircle(): void {
    // Adatta dimensioni in base alla size
    switch (this.size) {
      case 'sm':
        this.center = 30;
        this.radius = 24;
        this.strokeWidth = 3;
        this.viewBox = '0 0 60 60';
        break;
      case 'lg':
        this.center = 75;
        this.radius = 60;
        this.strokeWidth = 5;
        this.viewBox = '0 0 150 150';
        break;
      default:
        this.center = 50;
        this.radius = 40;
        this.strokeWidth = 4;
        this.viewBox = '0 0 100 100';
    }

    this.circumference = 2 * Math.PI * this.radius;
    this.calculateDashOffset();
  }

  private calculateDashOffset(): void {
    const clampedValue = Math.max(0, Math.min(100, this.value));
    this.dashOffset = this.circumference - (clampedValue / 100) * this.circumference;
  }

  private updateClasses(): void {
    const classList = ['progress-circle'];
    
    if (this.variant) {
      classList.push(`progress-circle--${this.variant}`);
    }
    
    if (this.size) {
      classList.push(`progress-circle--${this.size}`);
    }
    
    if (this.customClass) {
      classList.push(this.customClass);
    }

    this.circularClasses = classList.join(' ');
  }
}