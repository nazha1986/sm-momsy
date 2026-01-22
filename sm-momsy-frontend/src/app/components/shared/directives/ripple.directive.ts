// src/app/components/shared/directives/ripple.directive.ts
import { Directive, ElementRef, HostListener, Input, OnDestroy, Renderer2 } from '@angular/core';

@Directive({
  selector: '[appRipple]',
  standalone: true
})
export class RippleDirective implements OnDestroy {
  @Input() rippleColor: string = 'rgba(255, 255, 255, 0.6)';
  @Input() rippleDuration: number = 600;
  @Input() rippleDisabled: boolean = false;

  private rippleContainer: HTMLElement | null = null;

  constructor(
    private elementRef: ElementRef<HTMLElement>,
    private renderer: Renderer2
  ) {
    this.setupContainer();
  }

  @HostListener('click', ['$event'])
  onMouseDown(event: MouseEvent): void {
    if (this.rippleDisabled) {
      return;
    }

    this.createRipple(event);
  }

  private setupContainer(): void {
    const element = this.elementRef.nativeElement;
    
    // Assicurati che l'elemento abbia position relative
    const position = window.getComputedStyle(element).position;
    if (position === 'static') {
      this.renderer.setStyle(element, 'position', 'relative');
    }

    // Assicurati che l'elemento abbia overflow hidden
    this.renderer.setStyle(element, 'overflow', 'hidden');
  }

  private createRipple(event: MouseEvent): void {
    const element = this.elementRef.nativeElement;
    const rect = element.getBoundingClientRect();
    
    // Calcola la posizione del click relativa all'elemento
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    // Calcola il raggio per coprire l'intero elemento
    const radius = Math.sqrt(
      Math.pow(Math.max(x, rect.width - x), 2) + 
      Math.pow(Math.max(y, rect.height - y), 2)
    );

    // Crea l'elemento ripple
    const ripple = this.renderer.createElement('span');
    
    // Stili del ripple
    this.renderer.addClass(ripple, 'ripple-effect');
    this.renderer.setStyle(ripple, 'position', 'absolute');
    this.renderer.setStyle(ripple, 'border-radius', '50%');
    this.renderer.setStyle(ripple, 'background-color', this.rippleColor);
    this.renderer.setStyle(ripple, 'transform', 'scale(0)');
    this.renderer.setStyle(ripple, 'animation', `ripple-animation ${this.rippleDuration}ms ease-out`);
    this.renderer.setStyle(ripple, 'pointer-events', 'none');
    
    // Posiziona il ripple
    const size = radius * 2;
    this.renderer.setStyle(ripple, 'width', `${size}px`);
    this.renderer.setStyle(ripple, 'height', `${size}px`);
    this.renderer.setStyle(ripple, 'left', `${x - radius}px`);
    this.renderer.setStyle(ripple, 'top', `${y - radius}px`);

    // Aggiungi il ripple all'elemento
    this.renderer.appendChild(element, ripple);

    // Rimuovi il ripple dopo l'animazione
    setTimeout(() => {
      if (ripple && ripple.parentNode) {
        this.renderer.removeChild(element, ripple);
      }
    }, this.rippleDuration);
  }

  ngOnDestroy(): void {
    // Cleanup se necessario
    if (this.rippleContainer) {
      this.rippleContainer = null;
    }
  }
}