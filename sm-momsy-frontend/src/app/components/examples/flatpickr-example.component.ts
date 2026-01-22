// src/app/components/examples/flatpickr-example.component.ts
import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { DatepickerComponent } from '../shared/datepicker/datepicker.component';
import { FlatpickrService } from '../../services/flatpickr.service';
import { DateValidators } from '../../utils/date-validator';


@Component({
  selector: 'app-flatpickr-example',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, DatepickerComponent],
  template: `
    <div class="container py-5">
      <h1 class="mb-4">Flatpickr Datepicker - Esempi Completi</h1>

      <!-- CASO D'USO 1: FILTRI TABELLA ORDINI -->
      <div class="card mb-4">
        <div class="card__header">
          <h3 class="card__header__title">1. Filtri per Tabella Ordini</h3>
          <p class="text-muted mb-0">Filtraggio avanzato con range multipli</p>
        </div>
        <div class="card__body">
          <div class="row">
            <div class="col-md-3 mb-3">
              <label class="form-label">Data Creazione Da</label>
              <app-datepicker
                [(ngModel)]="orderFilters.createdFrom"
                [maxDate]="orderFilters.createdTo || today"
                placeholder="Da"
                (dateChange)="onOrderFilterChange()"
              ></app-datepicker>
            </div>
            <div class="col-md-3 mb-3">
              <label class="form-label">Data Creazione A</label>
              <app-datepicker
                [(ngModel)]="orderFilters.createdTo"
                [minDate]="orderFilters.createdFrom"
                [maxDate]="today"
                placeholder="A"
                (dateChange)="onOrderFilterChange()"
              ></app-datepicker>
            </div>
            <div class="col-md-3 mb-3">
              <label class="form-label">Ultima Attività Da</label>
              <app-datepicker
                [(ngModel)]="orderFilters.activityFrom"
                [maxDate]="orderFilters.activityTo || today"
                placeholder="Da"
                (dateChange)="onOrderFilterChange()"
              ></app-datepicker>
            </div>
            <div class="col-md-3 mb-3">
              <label class="form-label">Ultima Attività A</label>
              <app-datepicker
                [(ngModel)]="orderFilters.activityTo"
                [minDate]="orderFilters.activityFrom"
                [maxDate]="today"
                placeholder="A"
                (dateChange)="onOrderFilterChange()"
              ></app-datepicker>
            </div>
          </div>
          <div class="d-flex justify-content-end gap-2">
            <button class="btn btn--secondary" (click)="clearOrderFilters()">
              Pulisci Filtri
            </button>
            <button class="btn btn--primary" (click)="applyOrderFilters()">
              Applica Filtri
            </button>
          </div>
          <div class="alert alert--info mt-3" *ngIf="orderFiltersApplied">
            <strong>Filtri applicati:</strong> 
            {{ orderFilters.createdFrom | date:'dd/MM/yyyy' }} - {{ orderFilters.createdTo | date:'dd/MM/yyyy' }}
          </div>
        </div>
      </div>

      <!-- CASO D'USO 2: FORM CREAZIONE ORDINE -->
      <div class="card mb-4">
        <div class="card__header">
          <h3 class="card__header__title">2. Form Creazione Ordine</h3>
          <p class="text-muted mb-0">Validazione e vincoli tra date</p>
        </div>
        <div class="card__body">
          <form [formGroup]="orderForm" (ngSubmit)="onSubmitOrder()">
            <div class="row">
              <div class="col-md-6 mb-3">
                <label class="form-label required">Data Ordine</label>
                <app-datepicker
                  formControlName="orderDate"
                  [maxDate]="today"
                  placeholder="Seleziona data ordine"
                  [hasError]="isFieldInvalid(orderForm, 'orderDate')"
                ></app-datepicker>
                <div class="form-feedback--invalid" *ngIf="isFieldInvalid(orderForm, 'orderDate')">
                  La data dell'ordine è obbligatoria
                </div>
              </div>

              <div class="col-md-6 mb-3">
                <label class="form-label required">Data Consegna Prevista</label>
                <app-datepicker
                  formControlName="deliveryDate"
                  [minDate]="minDeliveryDate"
                  placeholder="Seleziona data consegna"
                  [hasError]="isFieldInvalid(orderForm, 'deliveryDate')"
                ></app-datepicker>
                <div class="form-feedback--invalid" *ngIf="isFieldInvalid(orderForm, 'deliveryDate')">
                  La data di consegna deve essere successiva alla data ordine
                </div>
              </div>
            </div>

            <div class="d-flex justify-content-end gap-2">
              <button type="button" class="btn btn--secondary" (click)="resetOrderForm()">
                Reset
              </button>
              <button type="submit" class="btn btn--primary" [disabled]="orderForm.invalid">
                Crea Ordine
              </button>
            </div>

            <div class="alert alert--success mt-3" *ngIf="orderSubmitted">
              <strong>Ordine creato con successo!</strong><br>
              Data: {{ orderForm.value.orderDate | date:'dd/MM/yyyy' }}<br>
              Consegna: {{ orderForm.value.deliveryDate | date:'dd/MM/yyyy' }}
            </div>
          </form>
        </div>
      </div>

      <!-- CASO D'USO 3: PRENOTAZIONE CON ORA -->
      <div class="card mb-4">
        <div class="card__header">
          <h3 class="card__header__title">3. Prenotazione con Data e Ora</h3>
          <p class="text-muted mb-0">Selezione di intervallo temporale completo</p>
        </div>
        <div class="card__body">
          <div class="row">
            <div class="col-md-6 mb-3">
              <label class="form-label required">Data e Ora Inizio</label>
              <app-datepicker
                [(ngModel)]="booking.startDateTime"
                [enableTime]="true"
                [minDate]="minBookingStart"
                dateFormat="d/m/Y H:i"
                placeholder="gg/mm/aaaa hh:mm"
                (dateChange)="onBookingStartChange($event)"
              ></app-datepicker>
            </div>

            <div class="col-md-6 mb-3">
              <label class="form-label required">Data e Ora Fine</label>
              <app-datepicker
                [(ngModel)]="booking.endDateTime"
                [enableTime]="true"
                [minDate]="minBookingEnd"
                dateFormat="d/m/Y H:i"
                placeholder="gg/mm/aaaa hh:mm"
                [disabled]="!booking.startDateTime"
                (dateChange)="calculateBookingDuration()"
              ></app-datepicker>
            </div>
          </div>

          <div class="alert alert--info" *ngIf="bookingDuration !== null">
            <strong>Durata prenotazione:</strong> {{ bookingDuration }} ore
          </div>
        </div>
      </div>

      <!-- CASO D'USO 4: DASHBOARD CON FILTRI RAPIDI -->
      <div class="card mb-4">
        <div class="card__header">
          <h3 class="card__header__title">4. Dashboard con Filtri Rapidi</h3>
          <p class="text-muted mb-0">Quick filters predefiniti</p>
        </div>
        <div class="card__body">
          <div class="d-flex gap-2 mb-4 flex-wrap">
            <button 
              class="btn"
              [class.btn--primary]="selectedPeriod === 'today'"
              [class.btn--outline]="selectedPeriod !== 'today'"
              (click)="setQuickFilter('today')"
            >
              Oggi
            </button>
            <button 
              class="btn"
              [class.btn--primary]="selectedPeriod === 'week'"
              [class.btn--outline]="selectedPeriod !== 'week'"
              (click)="setQuickFilter('week')"
            >
              Questa Settimana
            </button>
            <button 
              class="btn"
              [class.btn--primary]="selectedPeriod === 'month'"
              [class.btn--outline]="selectedPeriod !== 'month'"
              (click)="setQuickFilter('month')"
            >
              Questo Mese
            </button>
            <button 
              class="btn"
              [class.btn--primary]="selectedPeriod === 'custom'"
              [class.btn--outline]="selectedPeriod !== 'custom'"
              (click)="selectedPeriod = 'custom'"
            >
              Personalizzato
            </button>
          </div>

          <div class="row" *ngIf="selectedPeriod === 'custom'">
            <div class="col-md-6 mb-3">
              <label class="form-label">Da</label>
              <app-datepicker
                [(ngModel)]="customRange.from"
                [maxDate]="customRange.to || today"
                placeholder="Data inizio"
              ></app-datepicker>
            </div>
            <div class="col-md-6 mb-3">
              <label class="form-label">A</label>
              <app-datepicker
                [(ngModel)]="customRange.to"
                [minDate]="customRange.from"
                [maxDate]="today"
                placeholder="Data fine"
              ></app-datepicker>
            </div>
          </div>

          <div class="alert alert--success" *ngIf="customRange.from && customRange.to">
            <strong>Range selezionato:</strong> 
            Dal {{ customRange.from | date:'dd/MM/yyyy' }} al {{ customRange.to | date:'dd/MM/yyyy' }}
          </div>
        </div>
      </div>

      <!-- CASO D'USO 5: SELEZIONE DATE MULTIPLE (FERIE) -->
      <div class="card mb-4">
        <div class="card__header">
          <h3 class="card__header__title">5. Selezione Giorni di Ferie</h3>
          <p class="text-muted mb-0">Multiple dates selection</p>
        </div>
        <div class="card__body">
          <app-datepicker
            [(ngModel)]="vacationDays"
            mode="multiple"
            [minDate]="today"
            placeholder="Seleziona i giorni di ferie"
          ></app-datepicker>

          <div class="mt-3" *ngIf="vacationDays && vacationDays.length">
            <strong>Giorni selezionati: {{ vacationDays.length }}</strong>
            <div class="mt-2">
              <span 
                class="badge badge--primary me-2 mb-2" 
                *ngFor="let day of vacationDays"
              >
                {{ day | date:'dd/MM/yyyy' }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- CASO D'USO 6: FORM CON VALIDAZIONE AVANZATA -->
      <div class="card mb-4">
        <div class="card__header">
          <h3 class="card__header__title">6. Form con Validazione Avanzata</h3>
          <p class="text-muted mb-0">Custom validators e controlli complessi</p>
        </div>
        <div class="card__body">
          <form [formGroup]="advancedForm" (ngSubmit)="onSubmitAdvancedForm()">
            <div class="row">
              <div class="col-md-6 mb-3">
                <label class="form-label required">Data Appuntamento (solo giorni lavorativi)</label>
                <app-datepicker
                  formControlName="appointmentDate"
                  [minDate]="today"
                  placeholder="Seleziona data"
                  [hasError]="isFieldInvalid(advancedForm, 'appointmentDate')"
                ></app-datepicker>
                <div class="form-feedback--invalid" *ngIf="advancedForm.get('appointmentDate')?.hasError('required')">
                  Campo obbligatorio
                </div>
                <div class="form-feedback--invalid" *ngIf="advancedForm.get('appointmentDate')?.hasError('futureDate')">
                  La data deve essere futura
                </div>
                <div class="form-feedback--invalid" *ngIf="advancedForm.get('appointmentDate')?.hasError('workingDay')">
                  Seleziona un giorno lavorativo (Lun-Ven)
                </div>
              </div>

              <div class="col-md-6 mb-3">
                <label class="form-label required">Range Vacanza (min 3 giorni)</label>
                <app-datepicker
                  formControlName="vacationRange"
                  mode="range"
                  [minDate]="today"
                  placeholder="Seleziona periodo"
                  [hasError]="isFieldInvalid(advancedForm, 'vacationRange')"
                ></app-datepicker>
                <div class="form-feedback--invalid" *ngIf="advancedForm.get('vacationRange')?.hasError('required')">
                  Campo obbligatorio
                </div>
                <div class="form-feedback--invalid" *ngIf="advancedForm.get('vacationRange')?.hasError('minDateRange')">
                  Il periodo deve essere di almeno 3 giorni
                </div>
              </div>
            </div>

            <button type="submit" class="btn btn--primary" [disabled]="advancedForm.invalid">
              Invia Form
            </button>

            <div class="alert alert--success mt-3" *ngIf="advancedFormSubmitted">
              <strong>Form inviato con successo!</strong>
              <pre>{{ advancedForm.value | json }}</pre>
            </div>
          </form>
        </div>
      </div>

      <!-- CASO D'USO 7: RANGE CON SERVICE (METODO AVANZATO) -->
      <div class="card mb-4">
        <div class="card__header">
          <h3 class="card__header__title">7. Range Datepicker con Service</h3>
          <p class="text-muted mb-0">Inizializzazione tramite FlatpickrService</p>
        </div>
        <div class="card__body">
          <div class="date-range-container" style="display: flex; gap: 1rem;">
            <div style="flex: 1;">
              <label class="form-label">Data Inizio Reporting</label>
              <input
                type="text"
                id="report-from"
                class="form-control"
                placeholder="Da"
                readonly
              />
            </div>
            <div style="flex: 1;">
              <label class="form-label">Data Fine Reporting</label>
              <input
                type="text"
                id="report-to"
                class="form-control"
                placeholder="A"
                readonly
              />
            </div>
          </div>
          <small class="form-text mt-2 d-block text-muted">
            Questo range usa FlatpickrService per la gestione
          </small>
        </div>
      </div>

      <!-- CASO D'USO 8: INLINE CALENDAR -->
      <div class="card mb-4">
        <div class="card__header">
          <h3 class="card__header__title">8. Calendario Inline</h3>
          <p class="text-muted mb-0">Widget calendario sempre visibile</p>
        </div>
        <div class="card__body">
          <div class="row">
            <div class="col-md-6">
              <app-datepicker
                [(ngModel)]="inlineDate"
                [inline]="true"
                [showIcon]="false"
              ></app-datepicker>
            </div>
            <div class="col-md-6">
              <div class="alert alert--info" *ngIf="inlineDate">
                <h5>Data Selezionata</h5>
                <p class="mb-2"><strong>{{ inlineDate | date:'fullDate':'':'it' }}</strong></p>
                <p class="mb-0">{{ inlineDate | date:'dd/MM/yyyy' }}</p>
              </div>
              <div class="alert alert--light" *ngIf="!inlineDate">
                <p class="mb-0">Seleziona una data dal calendario</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- CASO D'USO 9: ESEMPI BASE -->
      <div class="card mb-4">
        <div class="card__header">
          <h3 class="card__header__title">9. Esempi Base e Dimensioni</h3>
          <p class="text-muted mb-0">Varianti di base del componente</p>
        </div>
        <div class="card__body">
          <div class="row mb-4">
            <div class="col-md-6 mb-3">
              <label class="form-label">Data Singola</label>
              <app-datepicker
                [(ngModel)]="singleDate"
                placeholder="Seleziona una data"
                (dateChange)="onSingleDateChange($event)"
              ></app-datepicker>
              <small class="form-text" *ngIf="singleDate">
                Selezionata: {{ singleDate | date:'dd/MM/yyyy' }}
              </small>
            </div>

            <div class="col-md-6 mb-3">
              <label class="form-label">Con Ora</label>
              <app-datepicker
                [(ngModel)]="dateWithTime"
                [enableTime]="true"
                dateFormat="d/m/Y H:i"
                placeholder="gg/mm/aaaa hh:mm"
              ></app-datepicker>
              <small class="form-text" *ngIf="dateWithTime">
                Selezionata: {{ dateWithTime | date:'dd/MM/yyyy HH:mm' }}
              </small>
            </div>
          </div>

          <div class="row">
            <div class="col-md-4 mb-3">
              <label class="form-label">Small</label>
              <app-datepicker
                [(ngModel)]="smallDate"
                size="sm"
                placeholder="Small size"
              ></app-datepicker>
            </div>

            <div class="col-md-4 mb-3">
              <label class="form-label">Normal</label>
              <app-datepicker
                [(ngModel)]="normalDate"
                placeholder="Normal size"
              ></app-datepicker>
            </div>

            <div class="col-md-4 mb-3">
              <label class="form-label">Large</label>
              <app-datepicker
                [(ngModel)]="largeDate"
                size="lg"
                placeholder="Large size"
              ></app-datepicker>
            </div>
          </div>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .form-feedback--invalid {
      display: block;
      margin-top: 0.375rem;
      font-size: 0.875rem;
      color: var(--danger, #ef4444);
    }

    .gap-2 {
      gap: 0.5rem;
    }

    .me-2 {
      margin-right: 0.5rem;
    }

    .mb-2 {
      margin-bottom: 0.5rem;
    }

    @media (max-width: 768px) {
      .date-range-container {
        flex-direction: column !important;
      }
    }
  `]
})
export class FlatpickrExampleComponent implements OnInit, OnDestroy {
  // Date di riferimento
  today = new Date();
  
  // CASO 1: Filtri Tabella Ordini
  orderFilters = {
    createdFrom: null as Date | null,
    createdTo: null as Date | null,
    activityFrom: null as Date | null,
    activityTo: null as Date | null
  };
  orderFiltersApplied = false;

  // CASO 2: Form Creazione Ordine
  orderForm!: FormGroup;
  orderSubmitted = false;
  minDeliveryDate: Date | null = null;

  // CASO 3: Prenotazione con Ora
  booking = {
    startDateTime: null as Date | null,
    endDateTime: null as Date | null
  };
  minBookingStart = new Date();
  minBookingEnd: Date | null = null;
  bookingDuration: number | null = null;

  // CASO 4: Dashboard Filtri Rapidi
  selectedPeriod: 'today' | 'week' | 'month' | 'custom' | null = null;
  customRange = {
    from: null as Date | null,
    to: null as Date | null
  };

  // CASO 5: Ferie Multiple
  vacationDays: Date[] | null = null;

  // CASO 6: Form con Validazione Avanzata
  advancedForm!: FormGroup;
  advancedFormSubmitted = false;

  // CASO 8: Inline Calendar
  inlineDate: Date | null = null;

  // CASO 9: Esempi Base
  singleDate: Date | null = null;
  dateWithTime: Date | null = null;
  smallDate: Date | null = null;
  normalDate: Date | null = null;
  largeDate: Date | null = null;

  constructor(
    private fb: FormBuilder,
    private flatpickrService: FlatpickrService
  ) {}

  ngOnInit(): void {
    this.initOrderForm();
    this.initAdvancedForm();
    this.initServiceRangePickers();
  }

  ngOnDestroy(): void {
    this.flatpickrService.destroyAll();
  }

  // ==========================================
  // CASO 1: FILTRI TABELLA ORDINI
  // ==========================================
  onOrderFilterChange(): void {
    console.log('Filtri ordini cambiati:', this.orderFilters);
  }

  clearOrderFilters(): void {
    this.orderFilters = {
      createdFrom: null,
      createdTo: null,
      activityFrom: null,
      activityTo: null
    };
    this.orderFiltersApplied = false;
  }

  applyOrderFilters(): void {
    console.log('Applica filtri ordini:', this.orderFilters);
    this.orderFiltersApplied = true;
  }

  // ==========================================
  // CASO 2: FORM CREAZIONE ORDINE
  // ==========================================
  private initOrderForm(): void {
    this.orderForm = this.fb.group({
      orderDate: [new Date(), Validators.required],
      deliveryDate: [null, Validators.required]
    });

    // Aggiorna data minima consegna quando cambia data ordine
    this.orderForm.get('orderDate')?.valueChanges.subscribe((date: Date) => {
      if (date) {
        this.minDeliveryDate = new Date(date);
        this.minDeliveryDate.setDate(this.minDeliveryDate.getDate() + 1);
        
        const deliveryDate = this.orderForm.get('deliveryDate')?.value;
        if (deliveryDate && deliveryDate < this.minDeliveryDate) {
          this.orderForm.get('deliveryDate')?.setValue(null);
        }
      }
    });
  }

  onSubmitOrder(): void {
    if (this.orderForm.valid) {
      console.log('Ordine creato:', this.orderForm.value);
      this.orderSubmitted = true;
      setTimeout(() => {
        this.orderSubmitted = false;
      }, 5000);
    }
  }

  resetOrderForm(): void {
    this.orderForm.reset({
      orderDate: new Date()
    });
    this.orderSubmitted = false;
  }

  // ==========================================
  // CASO 3: PRENOTAZIONE CON ORA
  // ==========================================
  onBookingStartChange(selectedDate: Date | Date[] | null): void {
    // Aggiungi un controllo per gestire sia Date che Date[]
    const date = Array.isArray(selectedDate) ? selectedDate[0] : selectedDate;

    if (date) {
      this.minBookingEnd = new Date(date);
      this.minBookingEnd.setHours(this.minBookingEnd.getHours() + 1);
      this.calculateBookingDuration();
    }
  }

  calculateBookingDuration(): void {
    if (this.booking.startDateTime && this.booking.endDateTime) {
      const diff = this.booking.endDateTime.getTime() - this.booking.startDateTime.getTime();
      this.bookingDuration = Math.round(diff / (1000 * 60 * 60));
    } else {
      this.bookingDuration = null;
    }
  }

  // ==========================================
  // CASO 4: DASHBOARD FILTRI RAPIDI
  // ==========================================
  setQuickFilter(period: 'today' | 'week' | 'month'): void {
    this.selectedPeriod = period;
    const now = new Date();

    switch (period) {
      case 'today':
        this.customRange.from = now;
        this.customRange.to = now;
        break;

      case 'week':
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay() + 1);
        this.customRange.from = startOfWeek;
        this.customRange.to = now;
        break;

      case 'month':
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        this.customRange.from = startOfMonth;
        this.customRange.to = now;
        break;
    }

    console.log('Filtro rapido applicato:', this.customRange);
  }

  // ==========================================
  // CASO 6: FORM CON VALIDAZIONE AVANZATA
  // ==========================================
  private initAdvancedForm(): void {
    this.advancedForm = this.fb.group({
      appointmentDate: [
        null, 
        [Validators.required, DateValidators.futureDate, DateValidators.workingDay]
      ],
      vacationRange: [
        null, 
        [Validators.required, DateValidators.minDateRange(3)]
      ]
    });
  }

  onSubmitAdvancedForm(): void {
    if (this.advancedForm.valid) {
      console.log('Form avanzato inviato:', this.advancedForm.value);
      this.advancedFormSubmitted = true;
      setTimeout(() => {
        this.advancedFormSubmitted = false;
      }, 5000);
    }
  }

  // ==========================================
  // CASO 7: RANGE CON SERVICE
  // ==========================================
  private initServiceRangePickers(): void {
    setTimeout(() => {
      this.flatpickrService.initRange(
        '#report-from',
        '#report-to',
        {
          dateFormat: 'd/m/Y',
          maxDate: this.today,
          onChange: (selectedDates, dateStr, instance) => {
            console.log('Range reporting cambiato:', selectedDates);
          }
        }
      );
    }, 100);
  }

  // ==========================================
  // CASO 9: ESEMPI BASE
  // ==========================================
  onSingleDateChange(date: Date | Date[] | null): void {
    console.log('Data singola cambiata:', date);
  }

  // ==========================================
  // UTILITY
  // ==========================================
  isFieldInvalid(form: FormGroup, fieldName: string): boolean {
    const field = form.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }
}