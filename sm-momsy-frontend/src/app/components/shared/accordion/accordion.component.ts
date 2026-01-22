// src/app/components/shared/accordion/accordion.component.ts
import { Component, Input, ContentChildren, QueryList, AfterContentInit } from '@angular/core';
import { CommonModule } from '@angular/common';


@Component({
  selector: 'app-accordion-item',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="accordion__item">
      <div class="accordion__header">
        <button 
          class="accordion__button"
          [attr.aria-expanded]="isOpen"
          (click)="toggle()"
          type="button"
        >
          {{ title }}
        </button>
      </div>
      <div class="accordion__collapse" [class.show]="isOpen">
        <div class="accordion__body">
          <ng-content></ng-content>
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class AccordionItemComponent {
  @Input() title = '';
  @Input() isOpen = false;
  
  accordion!: AccordionComponent;

  toggle() {
    this.isOpen = !this.isOpen;
    if (this.isOpen && this.accordion) {
      this.accordion.toggleItem(this);
    }
  }

  close() {
    this.isOpen = false;
  }
}

@Component({
  selector: 'app-accordion',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div [class]="accordionClasses">
      <ng-content></ng-content>
    </div>
  `,
  styles: []
})
export class AccordionComponent implements AfterContentInit {
  @Input() chevron = true;
  @Input() allowMultiple = false;
  @Input() variant: 'default' | 'borderless' | 'filled' = 'default';
  @Input() size: 'sm' | 'normal' | 'lg' = 'normal';

  @ContentChildren(AccordionItemComponent) items!: QueryList<AccordionItemComponent>;

  ngAfterContentInit() {
    this.items.forEach(item => {
      item.accordion = this;
    });
  }

  get accordionClasses(): string {
    return [
      'accordion',
      this.chevron ? 'accordion--chevron' : '',
      this.variant !== 'default' ? `accordion--${this.variant}` : '',
      this.size !== 'normal' ? `accordion--${this.size}` : ''
    ].filter(Boolean).join(' ');
  }

  toggleItem(item: AccordionItemComponent) {
    if (!this.allowMultiple) {
      this.items.forEach(i => {
        if (i !== item && i.isOpen) {
          i.close();
        }
      });
    }
  }
}
