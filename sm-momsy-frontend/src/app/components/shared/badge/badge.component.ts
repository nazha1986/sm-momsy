// src/app/components/shared/badge/badge.component.ts
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';

@Component({
  selector: 'app-badge',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  template: `
    <span [class]="badgeClasses" [attr.data-tooltip]="tooltip" [attr.data-position]="tooltipPosition">
      <i-feather *ngIf="icon && iconPosition === 'left'" [name]="icon" [attr.size]="iconSize" class="icon"></i-feather> <ng-content></ng-content>
      <i-feather *ngIf="icon && iconPosition === 'right'" [name]="icon" [attr.size]="iconSize" class="icon icon--right"></i-feather> </span>
  `,
  styles: []
})
export class BadgeComponent {
  @Input() variant: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'dark' | 'light' = 'primary';
  @Input() badgeStyle: 'solid' | 'outline' | 'light' = 'solid';
  @Input() size: 'xxs' | 'xs' | 'sm' | 'normal' | 'lg' = 'normal';
  @Input() pill = false;
  @Input() dot = false;
  @Input() icon?: string;
  @Input() iconSize: number = 14;
  @Input() iconPosition: 'left' | 'right' = 'left';
  @Input() tooltip?: string;
  @Input() tooltipPosition: 'top' | 'bottom' | 'left' | 'right' = 'top';

  get badgeClasses(): string {
    const classes = [
      'badge',
      `badge--${this.variant}`
    ];
    
    if (this.badgeStyle !== 'solid') {
      classes.push(`badge--${this.badgeStyle}`);
    }
    
    if (this.size !== 'normal') {
      classes.push(`badge--${this.size}`);
    }
    
    if (this.pill) {
      classes.push('badge--pill');
    }
    
    if (this.dot) {
      classes.push('badge--dot');
    }
    
    return classes.filter(Boolean).join(' ');
  }
}