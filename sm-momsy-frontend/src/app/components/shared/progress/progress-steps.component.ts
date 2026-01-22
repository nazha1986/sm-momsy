// src/app/components/shared/progress/progress-steps.component.ts

import { Component, Input, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Progress Steps Component
 * 
 * Componente per visualizzare progress steps sequenziali.
 * 
 * @example
 * // Progress steps base
 * <app-progress-steps [totalSteps]="5" [currentStep]="2"></app-progress-steps>
 * 
 * @example
 * // Progress steps con variante colore
 * <app-progress-steps 
 *   [totalSteps]="4" 
 *   [currentStep]="3"
 *   variant="success">
 * </app-progress-steps>
 * 
 * @example
 * // Progress steps grande
 * <app-progress-steps 
 *   [totalSteps]="3" 
 *   [currentStep]="2"
 *   size="lg"
 *   variant="primary">
 * </app-progress-steps>
 */
@Component({
  selector: 'app-progress-steps',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div [class]="stepsClasses" [attr.data-current-step]="currentStep">
      <div 
        *ngFor="let step of steps; let i = index"
        [class]="getStepClass(i + 1)">
      </div>
    </div>
  `,
  styleUrls: ['./progress-steps.component.scss']
})
export class ProgressStepsComponent implements OnInit, OnChanges {
  /** Numero totale di steps */
  @Input() totalSteps: number = 4;

  /** Step corrente (1-based) */
  @Input() currentStep: number = 1;

  /** Variante di colore */
  @Input() variant: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' = 'primary';

  /** Dimensione: 'sm' | 'md' | 'lg' */
  @Input() size: 'sm' | 'md' | 'lg' | '' = '';

  /** Classi CSS personalizzate */
  @Input() customClass: string = '';

  steps: number[] = [];
  stepsClasses: string = '';

  ngOnInit(): void {
    this.updateSteps();
    this.updateClasses();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['totalSteps']) {
      this.updateSteps();
    }
    this.updateClasses();
  }

  private updateSteps(): void {
    this.steps = Array.from({ length: this.totalSteps }, (_, i) => i + 1);
  }

  private updateClasses(): void {
    const classList = ['progress-steps'];
    
    if (this.variant) {
      classList.push(`progress-steps--${this.variant}`);
    }
    
    if (this.size) {
      classList.push(`progress-steps--${this.size}`);
    }
    
    if (this.customClass) {
      classList.push(this.customClass);
    }

    this.stepsClasses = classList.join(' ');
  }

  getStepClass(step: number): string {
    const classList = ['progress-steps__item'];
    
    if (step < this.currentStep) {
      classList.push('progress-steps__item--completed');
    } else if (step === this.currentStep) {
      classList.push('progress-steps__item--current');
    }

    return classList.join(' ');
  }
}