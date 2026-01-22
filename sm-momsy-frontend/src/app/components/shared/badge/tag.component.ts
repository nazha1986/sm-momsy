// src/app/components/shared/tag/tag.component.ts
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';

@Component({
  selector: 'app-tag',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  template: `
    <span [class]="tagClasses">
      <i-feather *ngIf="icon" [name]="icon" class="tag__icon"></i-feather>
      <ng-content></ng-content>
      <button 
        *ngIf="removable" 
        class="tag__close" 
        type="button"
        (click)="onRemove($event)"
        aria-label="Remove tag">
        <i-feather name="x"></i-feather>
      </button>
    </span>
  `,
  styles: []
})
export class TagComponent {
  @Input() variant: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' = 'primary';
  @Input() size: 'sm' | 'normal' | 'lg' = 'normal';
  @Input() rounded = false;
  @Input() bordered = false;
  @Input() removable = false;
  @Input() link = false;
  @Input() icon?: string;
  @Input() tagClass?: string='';

  @Output() remove = new EventEmitter<void>();

  get tagClasses(): string {
    return [
      this.tagClass,
      'tag',
      `tag--${this.variant}`,
      this.size !== 'normal' ? `tag--${this.size}` : '',
      this.rounded ? 'tag--rounded' : '',
      this.bordered ? 'tag--bordered' : '',
      this.link ? 'tag--link' : ''
    ].filter(Boolean).join(' ');
  }

  onRemove(event: Event) {
    event.stopPropagation();
    this.remove.emit();
  }
}