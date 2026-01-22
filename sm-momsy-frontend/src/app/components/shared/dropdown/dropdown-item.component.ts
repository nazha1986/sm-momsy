// src/app/components/shared/dropdown/dropdown-item.component.ts
import { Component, Input, HostListener, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';

@Component({
  selector: 'app-dropdown-item',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  template: `
    <a [class]="getClasses()"
       [attr.href]="href || null"
       (click)="onClick($event)">
      <i-feather *ngIf="icon"
                 [name]="icon"
                 class="item-icon">
      </i-feather>
      <ng-content></ng-content>
      <ng-content select="[badge]"></ng-content>
    </a>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class DropdownItemComponent {
  @Input() icon?: string;
  @Input() active: boolean = false;
  @Input() disabled: boolean = false;
  @Input() href?: string;
  @Input() color?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info'; // Nuovo Input

  @Output() itemClick = new EventEmitter<Event>();
  private isProcessing = false; 
  getClasses(): string {
    const classes = ['dropdown__item'];

    if (this.icon) {
      classes.push('dropdown__item--icon');
    }

    if (this.active) {
      classes.push('active');
    }

    if (this.disabled) {
      classes.push('disabled');
    }

    // Aggiungi la classe del colore se presente
    if (this.color) {
      classes.push(`dropdown__item--${this.color}`);
    }

    return classes.join(' ');
  }

  @HostListener('click', ['$event'])
  onClick(event: MouseEvent): void {
    // ✅ PREVIENI doppi click
    if (this.isProcessing) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    this.isProcessing = true;

    event.preventDefault();
    event.stopPropagation();
    
    this.itemClick.emit(event);

    // ✅ RESET dopo 500ms
    setTimeout(() => {
      this.isProcessing = false;
    }, 500);
  }
}

@Component({
  selector: 'app-dropdown-header',
  standalone: true,
  template: `<div class="dropdown__header"><ng-content></ng-content></div>`
})
export class DropdownHeaderComponent {}

@Component({
  selector: 'app-dropdown-divider',
  standalone: true,
  template: `<div class="dropdown__divider"></div>`
})
export class DropdownDividerComponent {}