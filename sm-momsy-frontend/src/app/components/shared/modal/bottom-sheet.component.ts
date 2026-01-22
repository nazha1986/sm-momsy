// src/app/components/shared/modal/bottom-sheet.component.ts

import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, TemplateRef, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

export type BottomSheetSize = 'sm' | 'md' | 'lg' | 'full';

@Component({
  selector: 'app-bottom-sheet',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  templateUrl: './bottom-sheet.component.html',
  styleUrls: ['./bottom-sheet.component.scss']
})
export class BottomSheetComponent implements OnInit, OnDestroy {
  @Input() sheetId: string = '';
  @Input() title: string = '';
  @Input() cssClass: string = '';
  @Input() backdrop: boolean = true;
  @Input() keyboard: boolean = true;
  @Input() showHeader: boolean = true;
  @Input() showFooter: boolean = false;
  @Input() bodyClass: string = '';
  @Input() buttons: any[] = [];
  @Input() contentTemplate?: TemplateRef<any>;
  @Input() templateContext: any = {};

  private safeHtmlContent!: SafeHtml;
  @Input()
  set htmlContent(content: string) {
    this.safeHtmlContent = this.sanitizer.bypassSecurityTrustHtml(content);
  }
  get htmlContent(): SafeHtml {
    return this.safeHtmlContent;
  }

  @Input() data: any = {};
  @Output() opened = new EventEmitter<void>();
  @Output() closed = new EventEmitter<any>();
  @Output() dismissed = new EventEmitter<any>();
  @Output() buttonClick = new EventEmitter<{button: any, event: Event}>();

  @ViewChild('sheetElement') sheetElement!: ElementRef;
  isVisible: boolean = false;
  hasCustomTitle: boolean = false;

  constructor(private sanitizer: DomSanitizer) {
    if (!this.sheetId) {
      this.sheetId = `bottom-sheet-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    }
  }

  ngOnInit() {
    if (this.keyboard) {
      document.addEventListener('keydown', this.handleKeydown.bind(this));
    }
  }

  ngOnDestroy() {
    document.removeEventListener('keydown', this.handleKeydown.bind(this));
  }

  open() {
    this.isVisible = true;
    document.body.classList.add('bottom-sheet-open');
    this.opened.emit();
  }

  close(result?: any) {
    this.isVisible = false;
    document.body.classList.remove('bottom-sheet-open');
    this.closed.emit(result);
  }

  dismiss(reason?: any) {
    this.isVisible = false;
    document.body.classList.remove('bottom-sheet-open');
    this.dismissed.emit(reason);
  }

  private handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && this.isVisible && this.keyboard) {
      this.dismiss('escape');
    }
  }

  onBackdropClick() {
    if (this.backdrop) {
      this.dismiss('backdrop');
    }
  }

  onButtonClick(button: any, event: Event) {
    this.buttonClick.emit({ button, event });
    if (button.onClick) {
      button.onClick(event, this);
    }
    if (button.closeOnClick !== false) {
      this.close(button.id || button.text);
    }
  }

  /**
   * **LOGICA CORRETTA PER LE CLASSI DEI BOTTONI**
   * Questa funzione ora gestisce correttamente i bottoni outline.
   */
  getButtonClass(button: any): string {
    let classes = ['btn'];
    const btnType = button.type || 'primary';
    
    // Aggiunge la classe del colore (es. 'btn--danger')
    classes.push(`btn--${btnType}`);

    // Se `isOutline` è true, aggiunge la classe 'btn--outline'
    if (button.isOutline) {
      classes.push('btn--outline');
    }

    if (button.size) {
        classes.push(`btn--${button.size}`);
    }
    if (button.class) {
        classes.push(button.class);
    }
    
    // Aggiunge una classe per il layout nel footer
    classes.push('btn--block');
    return classes.join(' ');
  }
}