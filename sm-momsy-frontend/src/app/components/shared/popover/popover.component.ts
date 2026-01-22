// src/app/components/shared/popover/popover.component.ts
import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, TemplateRef, ViewChild, ElementRef, Renderer2, HostListener, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

export type PopoverPosition = 'top' | 'bottom' | 'left' | 'right' | 'auto';
export type PopoverTrigger = 'hover' | 'click' | 'focus' | 'manual';
export type PopoverTheme = 'light' | 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';

@Component({
  selector: 'app-popover',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  template: `
    <div class="popover-wrapper" #wrapperElement>
      <div 
        class="popover-trigger"
        (mouseenter)="onMouseEnter()"
        (mouseleave)="onMouseLeave()"
        (click)="onClick($event)"
        (focusin)="onFocus()"
        (focusout)="onBlur()">
        <ng-content></ng-content>
      </div>
    </div>
  `,
  styles: [`
    .popover-wrapper {
      position: relative;
      display: inline-block;
    }
    .popover-trigger {
      display: inline-block;
      cursor: pointer;
    }
  `]
})
export class PopoverComponent implements OnInit, OnDestroy, AfterViewInit {
  @Input() content?: string;
  @Input() headerTitle?: string;
  @Input() position: PopoverPosition = 'top';
  @Input() trigger: PopoverTrigger = 'hover';
  @Input() theme: PopoverTheme = 'light';
  @Input() delay: number = 200;
  @Input() hideDelay: number = 100;
  @Input() disabled: boolean = false;
  @Input() showArrow: boolean = true;
  @Input() showFooter: boolean = false;
  @Input() offset: number = 10;
  @Input() maxWidth: string = '276px';
  @Input() customClass?: string;
  @Input() interactive: boolean = true;
  @Input() contentTemplate?: TemplateRef<any>;
  @Input() templateContext: any = {};
  @Input() set htmlContent(content: string) {
    this.safeHtmlContent = this.sanitizer.bypassSecurityTrustHtml(content);
  }
  get htmlContent(): string {
    return this.safeHtmlContent as string;
  }

  @Output() onShow = new EventEmitter<void>();
  @Output() onHide = new EventEmitter<void>();

  @ViewChild('wrapperElement', { read: ElementRef }) wrapperElement!: ElementRef;

  isVisible: boolean = false;
  hasCustomHeader: boolean = false;
  public safeHtmlContent!: SafeHtml;
  private popoverElement?: HTMLElement;
  private actualPosition: PopoverPosition = 'top';
  private showTimer?: any;
  private hideTimer?: any;
  // FIX: Cambia il tipo da (() => void) a (event: Event) => void
  private documentClickListener?: (event: Event) => void;

  constructor(
    private elementRef: ElementRef,
    private renderer: Renderer2,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit() {}

  ngAfterViewInit() {}

  ngOnDestroy() {
    this.clearTimers();
    this.destroyPopover();
    if (this.documentClickListener) {
      document.removeEventListener('click', this.documentClickListener);
    }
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
    this.createPopover();
    this.onShow.emit();

    if (this.trigger === 'click') {
      setTimeout(() => {
        // FIX: Crea una funzione con la signature corretta
        this.documentClickListener = (event: Event) => this.onDocumentClick(event);
        document.addEventListener('click', this.documentClickListener);
      }, 0);
    }
  }

  private doHide() {
    this.isVisible = false;
    this.destroyPopover();
    this.onHide.emit();

    if (this.documentClickListener) {
      document.removeEventListener('click', this.documentClickListener);
      this.documentClickListener = undefined;
    }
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

  onClick(event: Event) {
    event.stopPropagation();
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

  private onDocumentClick(event: Event) {
    const target = event.target as HTMLElement;
    const clickedInside = this.wrapperElement.nativeElement.contains(target) || 
                         (this.popoverElement && this.popoverElement.contains(target));
    
    if (!clickedInside) {
      this.hide();
    }
  }

  private createPopover() {
    this.popoverElement = this.renderer.createElement('div');
    this.renderer.addClass(this.popoverElement, 'popover');
    this.renderer.addClass(this.popoverElement, `popover-${this.actualPosition}`);
    this.renderer.addClass(this.popoverElement, `popover--${this.theme}`);
    
    if (this.customClass) {
      this.renderer.addClass(this.popoverElement, this.customClass);
    }

    this.renderer.setStyle(this.popoverElement, 'position', 'fixed');
    this.renderer.setStyle(this.popoverElement, 'z-index', '1060');
    this.renderer.setStyle(this.popoverElement, 'max-width', this.maxWidth);

    // Arrow
    if (this.showArrow) {
      const arrow = this.renderer.createElement('div');
      this.renderer.addClass(arrow, 'arrow');
      this.renderer.appendChild(this.popoverElement, arrow);
    }

    // Header
    if (this.headerTitle) {
      const header = this.renderer.createElement('div');
      this.renderer.addClass(header, 'popover-header');
      this.renderer.setProperty(header, 'textContent', this.headerTitle);
      this.renderer.appendChild(this.popoverElement, header);
    }

    // Body
    const body = this.renderer.createElement('div');
    this.renderer.addClass(body, 'popover-body');
    
    if (this.content) {
      this.renderer.setProperty(body, 'textContent', this.content);
    } else if (this.htmlContent) {
      this.renderer.setProperty(body, 'innerHTML', this.htmlContent);
    }
    
    this.renderer.appendChild(this.popoverElement, body);

    // Footer
    if (this.showFooter) {
      const footer = this.renderer.createElement('div');
      this.renderer.addClass(footer, 'popover-footer');
      this.renderer.appendChild(this.popoverElement, footer);
    }

    // Interactive - aggiunge eventi mouse
    if (this.interactive) {
      this.renderer.listen(this.popoverElement, 'mouseenter', () => {
        if (this.trigger === 'hover') {
          this.clearTimers();
        }
      });
      this.renderer.listen(this.popoverElement, 'mouseleave', () => {
        if (this.trigger === 'hover') {
          this.hide();
        }
      });
    }

    this.renderer.appendChild(document.body, this.popoverElement);
    
    setTimeout(() => this.positionPopover(), 0);
  }

  private destroyPopover() {
    if (this.popoverElement) {
      this.renderer.removeChild(document.body, this.popoverElement);
      this.popoverElement = undefined;
    }
  }

  private calculatePosition(): PopoverPosition {
    if (this.position !== 'auto') {
      return this.position;
    }

    const wrapper = this.wrapperElement?.nativeElement;
    if (!wrapper) return 'top';

    const rect = wrapper.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;

    if (rect.top > 150) return 'top';
    if (rect.bottom < viewportHeight - 150) return 'bottom';
    if (rect.right < viewportWidth - 200) return 'right';
    return 'left';
  }

  private positionPopover() {
    if (!this.popoverElement || !this.wrapperElement) return;

    const popover = this.popoverElement;
    const trigger = this.wrapperElement.nativeElement;
    const popoverRect = popover.getBoundingClientRect();
    const triggerRect = trigger.getBoundingClientRect();

    let top = 0;
    let left = 0;

    switch (this.actualPosition) {
      case 'top':
        top = triggerRect.top - popoverRect.height - this.offset;
        left = triggerRect.left + (triggerRect.width / 2) - (popoverRect.width / 2);
        break;
      case 'bottom':
        top = triggerRect.bottom + this.offset;
        left = triggerRect.left + (triggerRect.width / 2) - (popoverRect.width / 2);
        break;
      case 'left':
        top = triggerRect.top + (triggerRect.height / 2) - (popoverRect.height / 2);
        left = triggerRect.left - popoverRect.width - this.offset;
        break;
      case 'right':
        top = triggerRect.top + (triggerRect.height / 2) - (popoverRect.height / 2);
        left = triggerRect.right + this.offset;
        break;
    }

    // Keep within viewport
    const viewport = {
      width: window.innerWidth,
      height: window.innerHeight
    };

    if (left < 8) left = 8;
    if (left + popoverRect.width > viewport.width - 8) {
      left = viewport.width - popoverRect.width - 8;
    }
    if (top < 8) top = 8;
    if (top + popoverRect.height > viewport.height - 8) {
      top = viewport.height - popoverRect.height - 8;
    }

    this.renderer.setStyle(popover, 'top', `${top}px`);
    this.renderer.setStyle(popover, 'left', `${left}px`);
  }

  @HostListener('window:resize')
  onWindowResize() {
    if (this.isVisible) {
      this.positionPopover();
    }
  }

  @HostListener('window:scroll')
  onWindowScroll() {
    if (this.isVisible) {
      this.positionPopover();
    }
  }
}