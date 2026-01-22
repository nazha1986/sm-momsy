// src/app/components/shared/loaders/skeleton.component.ts
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-skeleton',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div 
      [class]="skeletonClasses" 
      [style.width]="width"
      [style.height]="height"
    ></div>
  `,
  styles: []
})
export class SkeletonComponent {
  @Input() type: 'text' | 'circle' | 'avatar' | 'button' | 'image' | 'card' | 'input' = 'text';
  @Input() size: 'sm' | 'normal' | 'lg' = 'normal';
  @Input() width?: string;
  @Input() height?: string;
  @Input() variant: 'light' | 'dark' = 'light';

  get skeletonClasses(): string {
    const classes = [
      'skeleton',
      `skeleton-${this.type}`
    ];

    // Aggiungi size solo per tipi specifici
    if (['circle', 'avatar', 'button'].includes(this.type) && this.size !== 'normal') {
      classes.push(`skeleton-${this.type}--${this.size}`);
    }

    if (this.variant !== 'light') {
      classes.push(`skeleton--${this.variant}`);
    }

    return classes.filter(Boolean).join(' ');
  }
}