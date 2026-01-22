// src/app/components/shared/progress/progress.component.ts

import { Component, Input, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Progress Component
 * 
 * Componente riutilizzabile per visualizzare barre di progresso in vari stili e formati.
 * 
 * @example
 * // Progress bar base
 * <app-progress [value]="75"></app-progress>
 * 
 * @example
 * // Progress bar con label
 * <app-progress 
 *   [value]="60" 
 *   [showLabel]="true"
 *   label="Completamento"
 *   [showValue]="true">
 * </app-progress>
 * 
 * @example
 * // Progress bar striped e animated
 * <app-progress 
 *   [value]="45" 
 *   [striped]="true"
 *   [animated]="true"
 *   variant="success">
 * </app-progress>
 * 
 * @example
 * // Progress bar con dimensioni personalizzate
 * <app-progress [value]="80" size="lg" variant="primary"></app-progress>
 */
@Component({
  selector: 'app-progress',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="progress-labeled" *ngIf="showLabel || label">
      <div class="progress-labeled__top" *ngIf="showLabel">
        <div class="progress-labeled__label">{{ label }}</div>
        <div class="progress-labeled__value" *ngIf="showValue">{{ value }}%</div>
      </div>
      <div [class]="progressClasses" [attr.role]="'progressbar'" 
           [attr.aria-valuenow]="value"
           [attr.aria-valuemin]="0" 
           [attr.aria-valuemax]="100">
        <div [class]="barClasses" [style.width.%]="value">
          <span *ngIf="showTextInside">{{ value }}%</span>
        </div>
      </div>
    </div>

    <div *ngIf="!showLabel && !label" 
         [class]="progressClasses"
         [attr.role]="'progressbar'"
         [attr.aria-valuenow]="value"
         [attr.aria-valuemin]="0"
         [attr.aria-valuemax]="100">
      <div [class]="barClasses" [style.width.%]="value">
        <span *ngIf="showTextInside">{{ value }}%</span>
      </div>
    </div>
  `,
  styleUrls: ['./progress.component.scss']
})
export class ProgressComponent implements OnInit, OnChanges {
  /** Valore percentuale della barra (0-100) */
  @Input() value: number = 0;

  /** Variante di colore: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' */
  @Input() variant: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' = 'primary';

  /** Dimensione della barra: 'sm' | 'md' | 'lg' | 'xl' */
  @Input() size: 'sm' | 'md' | 'lg' | 'xl' | '' = '';

  /** Se true, mostra strisce sulla barra */
  @Input() striped: boolean = false;

  /** Se true, anima le strisce */
  @Input() animated: boolean = false;

  /** Se true, mostra label sopra la barra */
  @Input() showLabel: boolean = false;

  /** Testo della label */
  @Input() label: string = '';

  /** Se true, mostra il valore percentuale */
  @Input() showValue: boolean = false;

  /** Se true, mostra il testo percentuale dentro la barra */
  @Input() showTextInside: boolean = false;

  /** Classi CSS personalizzate */
  @Input() customClass: string = '';

  progressClasses: string = '';
  barClasses: string = '';

  ngOnInit(): void {
    this.updateClasses();
  }

  ngOnChanges(changes: SimpleChanges): void {
    this.updateClasses();
  }

  private updateClasses(): void {
    // Limita il valore tra 0 e 100
    this.value = Math.max(0, Math.min(100, this.value));

    // Costruisci le classi per il container
    const progressClassList = ['progress'];
    
    if (this.size) {
      progressClassList.push(`progress-${this.size}`);
    }
    
    if (this.customClass) {
      progressClassList.push(this.customClass);
    }

    this.progressClasses = progressClassList.join(' ');

    // Costruisci le classi per la barra
    const barClassList = ['progress-bar'];
    
    if (this.variant) {
      barClassList.push(`progress-bar-${this.variant}`);
    }
    
    if (this.striped) {
      barClassList.push('progress-bar-striped');
    }
    
    if (this.animated) {
      barClassList.push('progress-bar-animated');
    }

    if (this.showTextInside) {
      barClassList.push('progress-labeled__text');
    }

    this.barClasses = barClassList.join(' ');
  }
}