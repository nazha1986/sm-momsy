// src/app/components/shared/loaders/spinner.component.ts
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-spinner',
  standalone: true,
  imports: [CommonModule],
  template: `<div [class]="spinnerClasses"></div>`,
  styles: []
})
export class SpinnerComponent {
  @Input() variant: 'info' | 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'light' | 'dark' = 'primary';
  @Input() size: 'sm' | 'normal' | 'lg' | 'xl' = 'normal';

  get spinnerClasses(): string {
    return [
      'spinner',
      `spinner--${this.variant}`,
      this.size !== 'normal' ? `spinner--${this.size}` : ''
    ].filter(Boolean).join(' ');
  }
}