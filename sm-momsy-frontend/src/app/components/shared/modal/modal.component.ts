// ModalComponent aggiornato per gestire correttamente le icone Feather
import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, TemplateRef, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ModalButton } from '../../../services/modal.service';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  template: `
    <!-- Modal statica nel template -->
    <div 
      class="modal fade"
      [class]="modalClasses"
      [id]="modalId"
      role="dialog"
      aria-modal="true"
      [attr.aria-labelledby]="modalId + '-title'"
      tabindex="-1"
      [style.display]="isVisible ? 'block' : 'none'"
      [class.show]="isVisible"
      #modalElement>
      
      <div [class]="dialogClasses">
        <div class="modal-content">
          
          <!-- Header -->
          <div class="modal-header" *ngIf="showHeader">
            <h5 class="modal-title" [id]="modalId + '-title'">
              <ng-content select="[slot=title]"></ng-content>
              <span *ngIf="title && !hasCustomTitle">{{ title }}</span>
            </h5>
            <button 
              type="button" 
              class="modal-close" 
              *ngIf="closeButton"
              (click)="close()"
              aria-label="Close">
              <i-feather name="x"></i-feather>
            </button>
          </div>

          <!-- Body -->
          <div class="modal-body" [class]="bodyClass">
            <!-- ICONA FEATHER RENDERIZZATA CORRETTAMENTE -->
            <div class="text-center" *ngIf="icon">
              <div class="confirm-icon mb-4" [class]="'icon-' + (iconColor || 'primary')">
                <i-feather [name]="icon" size="48"></i-feather>
              </div>
            </div>

            <!-- Contenuto personalizzato tramite template -->
            <ng-content *ngIf="!contentTemplate && !htmlContent"></ng-content>
            
            <!-- Template di contenuto -->
            <ng-container *ngIf="contentTemplate" [ngTemplateOutlet]="contentTemplate" [ngTemplateOutletContext]="templateContext">
            </ng-container>
            
            <!-- Contenuto HTML diretto -->
            <div *ngIf="htmlContent" [innerHTML]="htmlContent"></div>
          </div>

          <!-- Footer -->
          <div class="modal-footer" [class]="footerClass" *ngIf="showFooter">
            <!-- Slot per bottoni personalizzati -->
            <ng-content select="[slot=footer]"></ng-content>
            
            <!-- Bottoni predefiniti -->
            <ng-container *ngIf="buttons && buttons.length > 0">
            <ng-container *ngFor="let button of buttons; let i = index">
              <button 
                
                type="button"
                [id]="button.id || 'modal-btn-' + i"
                [class]="getButtonClass(button)"
                [disabled]="button.disabled"
                *ngIf="getButtonVisibility(button)"
                (click)="onButtonClick(button, $event)"          
                >
                
                <!-- Icona del bottone se specificata -->
                <i-feather 
                  *ngIf="button.icon  && (button.iconPosition ==='left' || !button.iconPosition)" 
                  [name]="button.icon" 
                  size="16"
                  class="me-2">
                </i-feather>
                
                {{ button.text }}

                <!-- Icona del bottone se specificata -->
                <i-feather 
                  *ngIf="button.icon && button.iconPosition ==='right'" 
                  [name]="button.icon" 
                  size="16"
                  class="ml-2">
                </i-feather>
              </button>
              </ng-container>
            </ng-container>
          </div>

        </div>
      </div>
    </div>

    <!-- Backdrop -->
    <div 
      class="modal-backdrop fade"
      [class.show]="isVisible && backdrop"
      *ngIf="isVisible && backdrop"
      (click)="onBackdropClick()">
    </div>
  `,
  styleUrls: ['./modal.component.scss']
})
export class ModalComponent implements OnInit, OnDestroy {
  @Input() modalId: string = '';
  @Input() title: string = '';
  @Input() size: 'sm' | 'md' | 'lg' | 'xl' | 'full' = 'md';
  @Input() variant: string = '';
  @Input() animation: string = 'fade';
  @Input() centered: boolean = false;
  @Input() scrollable: boolean = false;
  @Input() fullscreen: boolean | string = false;
  @Input() backdrop: boolean = true;
  @Input() keyboard: boolean = true;
  @Input() closeButton: boolean = true;
  @Input() showHeader: boolean = true;
  @Input() showFooter: boolean = true;
  @Input() bodyClass: string = '';
  @Input() footerClass: string = '';
  @Input() cssClass: string = '';
  
  // PROPRIETÀ ICONA - CHIAVE PER IL FIX
  @Input() icon: string = '';
  @Input() iconColor: string = 'primary';
  @Input() iconSize: string = '48';
  
  @Input() buttons: ModalButton[] = [];
  @Input() contentTemplate?: TemplateRef<any>;
  @Input() templateContext: any = {};
  @Input()
  set htmlContent(content: string) {
    this.safeHtmlContent = this.sanitizer.bypassSecurityTrustHtml(content);
  }
  get htmlContent(): string {
    return this.safeHtmlContent as string;
  }
  @Input() data: any = {};
  @Input() autoClose?: number;

  @Output() opened = new EventEmitter<void>();
  @Output() closed = new EventEmitter<any>();
  @Output() dismissed = new EventEmitter<any>();
  @Output() buttonClick = new EventEmitter<{button: any, event: Event}>();

  @ViewChild('modalElement') modalElement!: ElementRef;

  isVisible: boolean = false;
  hasCustomTitle: boolean = false;
  public safeHtmlContent!: SafeHtml;

  constructor(private cdr: ChangeDetectorRef, private sanitizer: DomSanitizer) {
    if (!this.modalId) {
      this.modalId = `modal-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    }
  }

  ngOnInit() {
    // Setup keyboard events
    if (this.keyboard) {
      document.addEventListener('keydown', this.handleKeydown.bind(this));
    }

    // Auto close
    if (this.autoClose) {
      setTimeout(() => {
        this.close();
      }, this.autoClose);
    }
  }

  ngOnDestroy() {
    document.removeEventListener('keydown', this.handleKeydown.bind(this));
  }

  get modalClasses(): string {
    let classes = ['modal', 'fade'];
    
    if (this.variant) {
      classes.push(`modal--${this.variant}`);
    }
    
    if (this.animation && this.animation !== 'fade') {
      classes.push(`modal--${this.animation}`);
    }
    
    if (this.cssClass) {
      classes.push(this.cssClass);
    }

    return classes.join(' ');
  }

  get dialogClasses(): string {
    let classes = ['modal-dialog'];
    
    if (this.size && this.size !== 'md') {
      classes.push(`modal-dialog-${this.size}`);
    }
    
    if (this.centered) {
      classes.push('modal-dialog-centered');
    }
    
    if (this.scrollable) {
      classes.push('modal-dialog-scrollable');
    }
    
    if (this.fullscreen) {
      if (typeof this.fullscreen === 'boolean') {
        classes.push('modal-fullscreen');
      } else {
        classes.push(`modal-fullscreen-${this.fullscreen}`);
      }
    }

    return classes.join(' ');
  }

  open() {
    this.isVisible = true;
    document.body.classList.add('modal-open');
    
    // Trigger change detection per assicurarsi che l'icona venga renderizzata
    this.cdr.detectChanges();
    
    this.opened.emit();
  }

  close(result?: any) {
    this.isVisible = false;
    document.body.classList.remove('modal-open');
    this.closed.emit(result);
  }

  dismiss(reason?: any) {
    this.isVisible = false;
    document.body.classList.remove('modal-open');
    this.dismissed.emit(reason);
  }

  private handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && this.isVisible && this.keyboard) {
      this.close();
    }
  }

  onBackdropClick() {
    if (this.backdrop) {
      this.close();
    }
  }

  onButtonClick(button: any, event: Event) {
    event.preventDefault();
    event.stopPropagation();
    
    this.buttonClick.emit({ button, event });
    
    if (button.onClick) {
      this.cdr.detectChanges();
      button.onClick(event, this); 
    }
    
    if (button.closeOnClick ?? false) {
      this.close();  // 3️⃣ Chiude il modal
    }
  }

  getButtonClass(button: any): string {
    let classes = ['btn'];
    
    if (button.type) {
      classes.push(`btn--${button.type}`);
    } else {
      classes.push('btn--primary');
    }
    
    if (button.size) {
      classes.push(`btn--${button.size}`);
    }
    
    if (button.class) {
      classes.push(button.class);
    }
    
    if (button.disabled) {
      classes.push('btn--disabled');
    }

    return classes.join(' ');
  }

  public getButtonVisibility(button: ModalButton): boolean {
  return button.isVisible ?? true; 
}
}