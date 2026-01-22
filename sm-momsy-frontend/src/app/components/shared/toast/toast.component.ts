
// src/app/components/shared/toast/toast.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { Toast, ToastService } from '../../../services/toast.service';
import { FeatherModule } from 'angular-feather';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  template: `
    <div class="toast-container" [class.chat-open]="chatWidgetOpen">
      <div 
        *ngFor="let toast of toasts; trackBy: trackByToastId" 
        class="toast"
        [class]="getToastClasses(toast)"
        [@slideAnimation]="'in'"
        (@slideAnimation.done)="onAnimationDone($event, toast)">
        
        <!-- Toast Icon -->
        <div class="toast__icon" [class]="getIconClasses(toast)">
            <i-feather *ngIf="toast.icon" [name]="toast.icon"></i-feather>
        </div>

        <!-- Toast Content -->
        <div class="toast__content">
          <div class="toast__title" *ngIf="toast.title">
            {{ toast.title }}
          </div>
          <div class="toast__message">
            {{ toast.message }}
          </div>
          
          <!-- Action Button -->
          <div class="toast__action" *ngIf="toast.action">
            <a href="#" (click)="executeAction($event, toast)">
              {{ toast.action.text }}
              <i class="feather" data-feather="chevron-right"></i>
            </a>
          </div>
        </div>

        <!-- Close Button -->
        <button class="toast__close" (click)="closeToast(toast.id)" aria-label="Chiudi notifica">
            <i-feather name="x"></i-feather>
        </button>

        <!-- Progress Bar (solo per toast temporanei) -->
        <div 
          class="toast__progress" 
          *ngIf="!toast.persistent && toast.duration! > 0"
          [style.animation-duration.ms]="toast.duration">
        </div>
      </div>
    </div>
  `,
  animations: [
    trigger('slideAnimation', [
      state('in', style({ transform: 'translateX(0)', opacity: 1 })),
      transition('void => *', [
        style({ transform: 'translateX(100%)', opacity: 0 }),
        animate('300ms cubic-bezier(0.4, 0, 0.2, 1)')
      ]),
      transition('* => void', [
        animate('300ms cubic-bezier(0.4, 0, 0.2, 1)', 
          style({ transform: 'translateX(100%)', opacity: 0 }))
      ])
    ])
  ]
})
export class ToastComponent implements OnInit, OnDestroy {
  toasts: Toast[] = [];
  chatWidgetOpen: boolean = false; // Può essere collegato a un servizio chat
  
  private subscription!: Subscription;

  constructor(private toastService: ToastService) {}

  ngOnInit() {
    this.subscription = this.toastService.toasts$.subscribe(
      toasts => this.toasts = toasts
    );
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  closeToast(id: string) {
    this.toastService.remove(id);
  }

  executeAction(event: Event, toast: Toast) {
    event.preventDefault();
    if (toast.action) {
      toast.action.callback();
      this.closeToast(toast.id);
    }
  }

  getToastClasses(toast: Toast): string {
    const classes = [`toast--${toast.type}`];
    return classes.join(' ');
  }

  getIconClasses(toast: Toast): string {
    return `toast__icon--${toast.type}`;
  }

  trackByToastId(index: number, toast: Toast): string {
    return toast.id;
  }

  onAnimationDone(event: any, toast: Toast) {
    // Gestione post-animazione se necessaria
  }
}

/*
ESEMPI DI UTILIZZO:

1. Nei componenti, inietta ToastService:
constructor(private toastService: ToastService) {}

2. Mostra toast semplici:
// Success
this.toastService.success('Operazione completata con successo!');

// Error
this.toastService.error('Si è verificato un errore durante il salvataggio');

// Warning
this.toastService.warning('Attenzione: alcuni campi sono vuoti');

// Info
this.toastService.info('Aggiornamento disponibile');

3. Toast personalizzati:
this.toastService.show({
  type: 'info',
  title: 'Nuovo messaggio',
  message: 'Hai ricevuto un nuovo messaggio da Mario',
  duration: 8000,
  action: {
    text: 'Visualizza',
    callback: () => this.openMessage()
  }
});

4. Toast persistente:
const toastId = this.toastService.show({
  type: 'warning',
  title: 'Connessione persa',
  message: 'Tentativo di riconnessione in corso...',
  persistent: true
});

// Rimuovilo manualmente quando necessario
this.toastService.remove(toastId);

5. Nel template principale (app.component.html):
<router-outlet></router-outlet>
<app-toast-container></app-toast-container>

6. Esempio con azioni HTTP:
saveData() {
  this.dataService.save(this.formData).subscribe({
    next: (result) => {
      this.toastService.success('Dati salvati correttamente!');
    },
    error: (error) => {
      this.toastService.error('Errore nel salvataggio: ' + error.message);
    }
  });
}
*/