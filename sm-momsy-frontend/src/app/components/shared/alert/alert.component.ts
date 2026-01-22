
// src/app/components/shared/alert/alert.component.ts
import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, ViewEncapsulation, AfterContentInit, ContentChildren, QueryList, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { FeatherModule } from 'angular-feather';

export type AlertType = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'dark' | 'light';
export type AlertVariant = 'solid' | 'outline' | 'light' | 'border-left' | 'shadow' | '';

@Component({
    selector: 'app-alert',
    standalone: true,
    imports: [CommonModule, FeatherModule],
    encapsulation: ViewEncapsulation.None,
    template: `
    <div 
      *ngIf="isVisible"
      class="alert"
      [class]="getAlertClasses()"
      role="alert"
      [@fadeAnimation]="isVisible ? 'visible' : 'hidden'">
      
      <!-- Alert Icon -->
      <div class="alert__icon" *ngIf="showIcon">
        <i-feather [name]="getIcon()"></i-feather>
      </div>

      <!-- Alert Content -->
      <div class="alert__content">
        <!-- Alert Title -->
        <div class="alert__title" *ngIf="title">
          {{ title }}
        </div>

        <!-- Alert Body -->
        <div class="alert__body">
          <ng-content></ng-content>
          <div *ngIf="message && !hasCustomContent" [innerHTML]="message"></div>
        </div>
      </div>

      <!-- Close Button -->
      <button 
        *ngIf="dismissible" 
        type="button" 
        class="alert__close"
        (click)="dismiss()"
        aria-label="Chiudi avviso">
        <i-feather name="x"></i-feather>
      </button>
    </div>
  `,
    animations: [
        trigger('fadeAnimation', [
            state('hidden', style({
                opacity: 0,
                transform: 'translateY(-10px)',
                height: '0px',
                padding: '0px',
                margin: '0px',
                overflow: 'hidden'
            })),
            state('visible', style({
                opacity: 1,
                transform: 'translateY(0)',
                height: '*',
                padding: '*',
                margin: '*',
                overflow: 'visible'
            })),
            transition('hidden => visible', animate('300ms ease-out')),
            transition('visible => hidden', animate('200ms ease-in'))
        ])
    ]
})
export class AlertComponent implements OnInit, OnDestroy, AfterContentInit {
    @Input() type: AlertType = 'primary';
    @Input() variant: AlertVariant = '';
    @Input() title?: string;
    @Input() message?: string;
    @Input() dismissible: boolean = false;
    @Input() showIcon: boolean = true;
    @Input() customIcon?: string;
    @Input() isVisible: boolean = true;
    @Input() autoClose?: number; // Millisecondi dopo i quali chiudere automaticamente
    @Input() size: 'mini' | 'normal' | 'sm' = 'normal';
    @Input() customClass?: string;

    @Output() onClose = new EventEmitter<void>();
    @Output() onShow = new EventEmitter<void>();

    hasCustomContent: boolean = false;
    private autoCloseTimer?: any;

    constructor(private elementRef: ElementRef) { }

    ngOnInit() {
        if (this.isVisible) {
            this.onShow.emit();
        }

        if (this.autoClose && this.autoClose > 0) {
            this.startAutoCloseTimer();
        }
    }

    ngAfterContentInit() {
        // Controlla se c'è contenuto personalizzato
        const content = this.elementRef.nativeElement.querySelector('.alert__body ng-content');
        this.hasCustomContent = content && content.childNodes.length > 0;
    }

    ngOnDestroy() {
        this.clearAutoCloseTimer();
    }

    dismiss() {
        this.isVisible = false;
        this.onClose.emit();
        this.clearAutoCloseTimer();
    }

    show() {
        this.isVisible = true;
        this.onShow.emit();

        if (this.autoClose && this.autoClose > 0) {
            this.startAutoCloseTimer();
        }
    }

    private startAutoCloseTimer() {
        this.clearAutoCloseTimer();
        this.autoCloseTimer = setTimeout(() => {
            this.dismiss();
        }, this.autoClose);
    }

    private clearAutoCloseTimer() {
        if (this.autoCloseTimer) {
            clearTimeout(this.autoCloseTimer);
            this.autoCloseTimer = null;
        }
    }

    getAlertClasses(): string {
        const classes = [
            `alert--${this.type}`,
            `alert--${this.variant}`
        ];

        if (this.dismissible) {
            classes.push('alert--dismissible');
        }

        if (this.size === 'mini') {
            classes.push('alert--mini');
        }
        if (this.size === 'sm') {
            classes.push('alert--sm');
        }

        if (this.customClass) {
            classes.push(this.customClass);
        }

        return classes.join(' ');
    }

    getIcon(): string {
        if (this.customIcon) {
            return this.customIcon;
        }

        const iconMap: Record<AlertType, string> = {
            primary: 'info',
            secondary: 'info',
            success: 'check-circle',
            danger: 'x-circle',
            warning: 'alert-triangle',
            info: 'info',
            dark: 'info',
            light: 'info'
        };

        return iconMap[this.type] || 'info';
    }
}


/*
ESEMPI DI UTILIZZO:

1. Alert Inline nel Template:
<app-alert 
  type="success" 
  title="Operazione completata!"
  [dismissible]="true"
  [autoClose]="5000">
  I dati sono stati salvati correttamente nel database.
</app-alert>

2. Alert con Contenuto HTML:
<app-alert type="warning" [showIcon]="true" [dismissible]="true">
  <strong>Attenzione!</strong> Alcuni campi del form contengono errori:
  <ul>
    <li>Email non valida</li>
    <li>Password troppo corta</li>
  </ul>
</app-alert>

3. Setup nel componente principale (app.component.ts):
import { Component, ViewChild, ViewContainerRef, AfterViewInit } from '@angular/core';
import { AlertService } from './services/alert.service';

@Component({
  selector: 'app-root',
  template: `
    <div #alertContainer class="alert-container"></div>
    <router-outlet></router-outlet>
  `,
  styles: [`
    .alert-container {
      position: fixed;
      top: 1rem;
      right: 1rem;
      z-index: 1050;
      max-width: 400px;
    }
  `]
})
export class AppComponent implements AfterViewInit {
  @ViewChild('alertContainer', { read: ViewContainerRef }) alertContainer!: ViewContainerRef;

  constructor(private alertService: AlertService) {}

  ngAfterViewInit() {
    this.alertService.setContainer(this.alertContainer);
  }
}

4. Uso nei componenti:
export class MyComponent {
  constructor(private alertService: AlertService) {}

  saveData() {
    this.dataService.save(this.formData).subscribe({
      next: (result) => {
        this.alertService.success('Dati salvati correttamente!');
      },
      error: (error) => {
        this.alertService.error('Errore nel salvataggio: ' + error.message);
      }
    });
  }

  showWarning() {
    this.alertService.warning('Attenzione: questa azione non può essere annullata', 'Conferma');
  }
}

5. Alert con auto-dismiss personalizzato:
this.alertService.show({
  type: 'info',
  title: 'Aggiornamento',
  message: 'Nuova versione disponibile',
  autoClose: 10000,
  variant: 'border-left'
});

6. Alert persistente (senza auto-dismiss):
this.alertService.show({
  type: 'danger',
  title: 'Errore Critico',
  message: 'Connessione al server persa',
  dismissible: true,
  variant: 'solid'
  // autoClose non specificato = rimane fino alla chiusura manuale
});

        this.alertService.success('Dati salvati con successo!');

        // Alert di successo con stile 'outline'
        this.alertService.successOutline('Operazione completata, ma richiede una verifica.');

        // Alert di avviso con bordo a sinistra
        this.alertService.warningBordered('Il tuo abbonamento sta per scadere.');
        
        // Alert informativo con lo stile 'light' (sfondo chiaro)
        this.alertService.infoLight('È disponibile un nuovo aggiornamento per l\'applicazione.');
        this.alertService.infoShadow('Questo è un alert con ombra.');

*/