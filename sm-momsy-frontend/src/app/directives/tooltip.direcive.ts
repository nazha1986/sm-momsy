// src/app/directives/tooltip.directive.ts
import { Directive, Input, OnInit, OnDestroy, ElementRef, Renderer2, HostListener } from '@angular/core';
import { TooltipPosition, TooltipTheme } from '../components/shared/tooltip/tooltip.component';

@Directive({
  selector: '[appTooltip]',
  standalone: true
})
export class TooltipDirective implements OnInit, OnDestroy {
  @Input('appTooltip') tooltipText: string = '';
  @Input() tooltipPosition: TooltipPosition = 'top';
  @Input() tooltipTheme: TooltipTheme = 'dark';
  @Input() tooltipDelay: number = 500;
  @Input() tooltipDisabled: boolean = false;

  private tooltip?: HTMLElement;
  private showTimer?: any;
  private hideTimer?: any;

  constructor(
    private elementRef: ElementRef,
    private renderer: Renderer2
  ) {}

  ngOnInit() {
    // Aggiungi attributi ARIA per accessibilità
    this.renderer.setAttribute(this.elementRef.nativeElement, 'aria-describedby', 'tooltip');
  }

  ngOnDestroy() {
    this.removeTooltip();
    this.clearTimers();
  }

  @HostListener('mouseenter')
  onMouseEnter() {
    if (!this.tooltipDisabled && this.tooltipText) {
      this.clearTimers();
      this.showTimer = setTimeout(() => {
        this.showTooltip();
      }, this.tooltipDelay);
    }
  }

  @HostListener('mouseleave')
  onMouseLeave() {
    this.clearTimers();
    this.hideTimer = setTimeout(() => {
      this.removeTooltip();
    }, 100);
  }

  @HostListener('focus')
  onFocus() {
    if (!this.tooltipDisabled && this.tooltipText) {
      this.showTooltip();
    }
  }

  @HostListener('blur')
  onBlur() {
    this.removeTooltip();
  }

  private showTooltip() {
    if (this.tooltip) return;

    // Crea il tooltip
    this.tooltip = this.renderer.createElement('div');
    this.renderer.addClass(this.tooltip, 'tooltip');
    this.renderer.addClass(this.tooltip, `tooltip--${this.tooltipPosition}`);
    this.renderer.addClass(this.tooltip, `tooltip--${this.tooltipTheme}`);
    this.renderer.setStyle(this.tooltip, 'position', 'absolute');
    this.renderer.setStyle(this.tooltip, 'z-index', '1070');
    this.renderer.setStyle(this.tooltip, 'pointer-events', 'none');

    // Inner content
    const inner = this.renderer.createElement('div');
    this.renderer.addClass(inner, 'tooltip-inner');
    this.renderer.setProperty(inner, 'textContent', this.tooltipText);
    this.renderer.appendChild(this.tooltip, inner);

    // Arrow
    const arrow = this.renderer.createElement('div');
    this.renderer.addClass(arrow, 'arrow');
    this.renderer.appendChild(this.tooltip, arrow);

    // Aggiungi al DOM
    this.renderer.appendChild(document.body, this.tooltip);

    // Posiziona il tooltip
    this.positionTooltip();

    // Animazione
    this.renderer.setStyle(this.tooltip, 'opacity', '0');
    setTimeout(() => {
      this.renderer.setStyle(this.tooltip, 'opacity', '1');
      this.renderer.setStyle(this.tooltip, 'transition', 'opacity 150ms ease-in-out');
    }, 10);
  }

  private removeTooltip() {
    if (this.tooltip) {
      this.renderer.removeChild(document.body, this.tooltip);
      this.tooltip = undefined;
    }
  }

  private positionTooltip() {
    if (!this.tooltip) return;

    const hostRect = this.elementRef.nativeElement.getBoundingClientRect();
    const tooltipRect = this.tooltip.getBoundingClientRect();

    let top = 0;
    let left = 0;

    switch (this.tooltipPosition) {
      case 'top':
        top = hostRect.top - tooltipRect.height - 8;
        left = hostRect.left + (hostRect.width / 2) - (tooltipRect.width / 2);
        break;
      case 'bottom':
        top = hostRect.bottom + 8;
        left = hostRect.left + (hostRect.width / 2) - (tooltipRect.width / 2);
        break;
      case 'left':
        top = hostRect.top + (hostRect.height / 2) - (tooltipRect.height / 2);
        left = hostRect.left - tooltipRect.width - 8;
        break;
      case 'right':
        top = hostRect.top + (hostRect.height / 2) - (tooltipRect.height / 2);
        left = hostRect.right + 8;
        break;
    }

    // Aggiusta se va fuori dallo schermo
    const viewport = {
      width: window.innerWidth,
      height: window.innerHeight
    };

    if (left < 0) left = 8;
    if (left + tooltipRect.width > viewport.width) {
      left = viewport.width - tooltipRect.width - 8;
    }
    if (top < 0) top = 8;
    if (top + tooltipRect.height > viewport.height) {
      top = viewport.height - tooltipRect.height - 8;
    }

    this.renderer.setStyle(this.tooltip, 'top', `${top + window.scrollY}px`);
    this.renderer.setStyle(this.tooltip, 'left', `${left + window.scrollX}px`);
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
}