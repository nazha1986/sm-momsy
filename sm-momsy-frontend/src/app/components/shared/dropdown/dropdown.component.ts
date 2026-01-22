// dropdown.component.ts
import { Component, Input, Output, EventEmitter, ContentChild, ElementRef, AfterContentInit, ChangeDetectorRef, Directive } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';
import { ClickOutsideDirective } from '../directives/click-outside.directive';
import { TriggerDirective } from '../directives/trigger.directive';

@Component({
  selector: 'app-dropdown',
  standalone: true,
  imports: [CommonModule, ClickOutsideDirective, FeatherModule],
  templateUrl: './dropdown.component.html',
  styleUrls: ['./dropdown.component.scss']
})
export class DropdownComponent implements AfterContentInit {
  @Input() label: string = '';
  @Input() position: 'left' | 'right' | 'center' | 'top' = 'left';
  @Input() variant: string = 'default';
  @Input() size: 'sm' | 'default' | 'lg' = 'default';
  @Input() showCaret: boolean = true;
  @Input() buttonClass: string = 'btn btn--primary';
  @Input() disabled: boolean = false;
  @Input() align: 'left' | 'right' | 'center' = 'left';
  
  @Output() opened = new EventEmitter<void>();
  @Output() closed = new EventEmitter<void>();
  @Output() openChange = new EventEmitter<boolean>();
  // Modifica questa riga per cercare la direttiva invece di una template reference
  @ContentChild(TriggerDirective, { read: ElementRef }) customTrigger?: ElementRef;

  isOpen: boolean = false;
  hasCustomTrigger: boolean = false;

  constructor(private cdr: ChangeDetectorRef) {}

  ngAfterContentInit() {
    this.hasCustomTrigger = !!this.customTrigger;
    this.cdr.detectChanges();
  }

  toggle(event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    
    if (this.disabled) {
      return;
    }
    
    this.isOpen = !this.isOpen;
    
    if (this.isOpen) {
      this.opened.emit();
    } else {
      this.closed.emit();
    }
    
    this.openChange.emit(this.isOpen); 
    this.cdr.detectChanges();
  }

  close(): void {
    if (this.isOpen) {
      this.isOpen = false;
      this.closed.emit();
      this.cdr.detectChanges();
    }
  }

  getMenuClasses(): string {
    const classes = ['dropdown__menu'];
    
    if (this.isOpen) {
      classes.push('show');
    }
    
    const alignment = this.align || this.position;
    if (alignment && alignment !== 'left') {
      classes.push(`dropdown__menu--${alignment}`);
    }
    
    if (this.variant && this.variant !== 'default') {
      classes.push(`dropdown__menu--${this.variant}`);
    }
    
    if (this.size && this.size !== 'default') {
      classes.push(`dropdown__menu--${this.size}`);
    }
    
    return classes.join(' ');
  }
}