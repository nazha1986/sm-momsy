// src/app/components/shared/tooltip/tooltip.component.ts
import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, ElementRef, Renderer2, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, state, style, transition, animate } from '@angular/animations';

export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right' | 'auto';
export type TooltipTrigger = 'hover' | 'click' | 'focus' | 'manual';
export type TooltipTheme = 'dark' | 'light' | 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';

@Component({
  selector: 'app-tooltip',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div 
      class="tooltip-wrapper"
      #wrapperElement
      (mouseenter)="onMouseEnter()"
      (mouseleave)="onMouseLeave()"
      (click)="onClick()"
      (focusin)="onFocus()"
      (focusout)="onBlur()">
      
      <!-- Contenuto che attiva il tooltip -->
      <ng-content></ng-content>

      <!-- Tooltip -->
      <div 
        *ngIf="isVisible"
        class="tooltip"
        [class]="getTooltipClasses()"
        [@tooltipAnimation]="isVisible ? 'visible' : 'hidden'"
        #tooltipElement>
        
        <div class="tooltip-inner">
          {{ content }}
          <ng-container *ngIf="!content">
            <ng-content select="[slot=tooltip]"></ng-content>
          </ng-container>
        </div>
        
        <!-- Arrow -->
        <div class="arrow" *ngIf="showArrow"></div>
      </div>
    </div>
  `,
  animations: [
    trigger('tooltipAnimation', [
      state('hidden', style({ 
        opacity: 0,
        transform: '{{transform}}',
        pointerEvents: 'none'
      }), {
        params: { transform: 'translateY(-10px)' }
      }),
      state('visible', style({ 
        opacity: 1,
        transform: 'translateY(0) translateX(0)',
        pointerEvents: 'auto'
      })),
      transition('hidden => visible', animate('150ms cubic-bezier(0.4, 0, 0.2, 1)')),
      transition('visible => hidden', animate('100ms ease-in'))
    ])
  ]
})
export class TooltipComponent implements OnInit, OnDestroy {
  @Input() content?: string;
  @Input() position: TooltipPosition = 'top';
  @Input() trigger: TooltipTrigger = 'hover';
  @Input() theme: TooltipTheme = 'dark';
  @Input() delay: number = 0;
  @Input() hideDelay: number = 0;
  @Input() disabled: boolean = false;
  @Input() showArrow: boolean = true;
  @Input() offset: number = 8;
  @Input() maxWidth: string = '200px';
  @Input() customClass?: string;
  @Input() interactive: boolean = false; // Permette hover sul tooltip stesso

  @Output() onShow = new EventEmitter<void>();
  @Output() onHide = new EventEmitter<void>();

  @ViewChild('wrapperElement') wrapperElement!: ElementRef;
  @ViewChild('tooltipElement') tooltipElement!: ElementRef;

  isVisible: boolean = false;
  private showTimer?: any;
  private hideTimer?: any;
  private actualPosition: TooltipPosition = 'top';

  constructor(
    private elementRef: ElementRef,
    private renderer: Renderer2
  ) {}

  ngOnInit() {
    this.actualPosition = this.position;
  }

  ngOnDestroy() {
    this.clearTimers();
  }

  show() {
    if (this.disabled || this.isVisible) return;

    this.clearTimers();

    if (this.delay > 0) {
      this.showTimer = setTimeout(() => {
        this.doShow();
      }, this.delay);
    } else {
      this.doShow();
    }
  }

  hide() {
    if (!this.isVisible) return;

    this.clearTimers();

    if (this.hideDelay > 0) {
      this.hideTimer = setTimeout(() => {
        this.doHide();
      }, this.hideDelay);
    } else {
      this.doHide();
    }
  }

  toggle() {
    if (this.isVisible) {
      this.hide();
    } else {
      this.show();
    }
  }

  private doShow() {
    this.isVisible = true;
    this.actualPosition = this.calculatePosition();
    this.onShow.emit();
  }

  private doHide() {
    this.isVisible = false;
    this.onHide.emit();
  }

  private clearTimers() {
    if (this.showTimer) {
      clearTimeout(this.showTimer);
      this.showTimer = null;
    }
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
  }

  // Event handlers
  onMouseEnter() {
    if (this.trigger === 'hover') {
      this.show();
    }
  }

  onMouseLeave() {
    if (this.trigger === 'hover' && !this.interactive) {
      this.hide();
    }
  }

  onClick() {
    if (this.trigger === 'click') {
      this.toggle();
    }
  }

  onFocus() {
    if (this.trigger === 'focus') {
      this.show();
    }
  }

  onBlur() {
    if (this.trigger === 'focus') {
      this.hide();
    }
  }

  private calculatePosition(): TooltipPosition {
    if (this.position !== 'auto') {
      return this.position;
    }

    // Auto-positioning logic
    const wrapper = this.wrapperElement?.nativeElement;
    if (!wrapper) return 'top';

    const rect = wrapper.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;

    // Check if there's space above
    if (rect.top > 100) return 'top';
    
    // Check if there's space below
    if (rect.bottom < viewportHeight - 100) return 'bottom';
    
    // Check if there's space to the right
    if (rect.right < viewportWidth - 150) return 'right';
    
    // Default to left
    return 'left';
  }

  getTooltipClasses(): string {
    const classes = [
      `tooltip--${this.actualPosition}`,
      `tooltip--${this.theme}`
    ];

    if (this.customClass) {
      classes.push(this.customClass);
    }

    return classes.join(' ');
  }
}

// ================================================================================================


/*
ESEMPI DI UTILIZZO:

1. Tooltip Component (Avanzato):
<app-tooltip content="Questo è un tooltip" position="top" theme="dark">
  <button class="btn btn--primary">Hover me</button>
</app-tooltip>

2. Tooltip con Contenuto Personalizzato:
<app-tooltip position="right" theme="light" [interactive]="true">
  <button class="btn btn--secondary">Info</button>
  
  <div slot="tooltip">
    <strong>Informazioni dettagliate</strong>
    <p>Questo è un contenuto più ricco con HTML.</p>
  </div>
</app-tooltip>

3. Tooltip Direttiva (Semplice):
<button 
  class="btn btn--primary" 
  appTooltip="Salva le modifiche" 
  tooltipPosition="top">
  Salva
</button>

4. Tooltip con Click Trigger:
<app-tooltip 
  content="Cliccato per mostrare info" 
  trigger="click" 
  position="bottom">
  <i class="feather" data-feather="help-circle"></i>
</app-tooltip>

5. Tooltip Condizionale:
<button 
  appTooltip="Funzione non disponibile" 
  [tooltipDisabled]="!isDisabled"
  tooltipTheme="warning"
  [disabled]="isDisabled"
  class="btn btn--primary">
  {{ isDisabled ? 'Disabilitato' : 'Attivo' }}
</button>

6. Nel Component TypeScript:
export class MyComponent {
  showTooltipProgrammatically() {
    // Se usi ViewChild per accedere al tooltip component
    this.tooltipComponent.show();
  }
}

7. Tooltip per Form Validation:
<div class="form-group">
  <label>Email</label>
  <div class="input-group">
    <input 
      type="email" 
      class="form-control"
      [(ngModel)]="email">
    
    <app-tooltip 
      *ngIf="emailError" 
      content="Formato email non valido"
      theme="danger"
      position="top"
      trigger="hover">
      <i class="feather text-danger" data-feather="alert-circle"></i>
    </app-tooltip>
  </div>
</div>

8. Tooltip per Icone di Azione:
<div class="action-buttons">
  <button appTooltip="Modifica" tooltipPosition="top" class="btn btn--ghost">
    <i class="feather" data-feather="edit"></i>
  </button>
  <button appTooltip="Elimina" tooltipPosition="top" tooltipTheme="danger" class="btn btn--ghost">
    <i class="feather" data-feather="trash-2"></i>
  </button>
  <button appTooltip="Condividi" tooltipPosition="top" class="btn btn--ghost">
    <i class="feather" data-feather="share-2"></i>
  </button>
</div>
*/