// src/app/components/shared/badge/status-badge.component.ts
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span [class]="statusClasses">
      <ng-content></ng-content>
    </span>
  `,
  styles: []
})
export class StatusBadgeComponent {
  @Input() status: 'active' | 'inactive' | 'pending' | 'completed' | 'error' | 'warning' | 'draft' | 'online' | 'offline' | 'pending-active' | 'paused' | 'info' = 'active';
  @Input() size: 'sm' | 'normal' | 'lg' = 'normal';
  get statusClasses(): string {
    return [
      'status-badge',
      `status-badge--${this.status}`,
      this.size !== 'normal' ? `status-badge--${this.size}` : ''
    ].filter(Boolean).join(' ');
  }
}