// src/app/components/shared/datepicker/datepicker.component.ts - VERSIONE FIXED
import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, ViewChild, ElementRef, forwardRef, ChangeDetectorRef, NgZone, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, NG_VALIDATORS, Validator, AbstractControl, ValidationErrors } from '@angular/forms';
import flatpickr from 'flatpickr';
import { Italian } from 'flatpickr/dist/l10n/it';
import type { Instance as FlatpickrInstance } from 'flatpickr/dist/types/instance';

export type DatepickerMode = 'single' | 'range' | 'multiple';

@Component({
  selector: 'app-datepicker',
  standalone: true,
  imports: [CommonModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DatepickerComponent),
      multi: true
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => DatepickerComponent),
      multi: true
    }
  ],
  template: `
    <div class="datepicker-wrapper" [class.has-error]="hasError">
      <input
        #flatpickrInput
        type="text"
        class="form-control"
        [class.form-control--sm]="size === 'sm'"
        [class.form-control--lg]="size === 'lg'"
        [placeholder]="placeholder"
        [disabled]="disabled"
        [readonly]="readonly"
      />
      <span class="datepicker-icon" *ngIf="showIcon">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
          <line x1="16" y1="2" x2="16" y2="6"></line>
          <line x1="8" y1="2" x2="8" y2="6"></line>
          <line x1="3" y1="10" x2="21" y2="10"></line>
        </svg>
      </span>
    </div>
  `,
  styles: [`
    .datepicker-wrapper {
      position: relative;
      flex: 1;

      &:not(:last-child) {
        margin-right: 2rem;
      }

      &.has-error .form-control {
        border-color: var(--danger, #ef4444);
      }
    }

    .datepicker-icon {
      position: absolute;
      right: 1rem;
      top: 50%;
      transform: translateY(-50%);
      color: #6b7280;
      pointer-events: none;
      z-index: 2;
    }

    .form-control {
      padding-right: 2.5rem;
    }
  `]
})
export class DatepickerComponent implements OnInit, AfterViewInit, OnDestroy, ControlValueAccessor, Validator {
  @ViewChild('flatpickrInput', { static: true }) flatpickrInput!: ElementRef<HTMLInputElement>;

  // Input properties
  @Input() mode: DatepickerMode = 'single';
  @Input() placeholder = 'Seleziona data';
  @Input() dateFormat = 'd/m/Y';
  @Input() enableTime = false;
  @Input() timeFormat24h = true;
  @Input() minDate?: Date | string | null;
  @Input() maxDate?: Date | string | null;
  @Input() disabled = false;
  @Input() readonly = false;
  @Input() showIcon = true;
  @Input() size: 'sm' | 'normal' | 'lg' = 'normal';
  @Input() hasError = false;
  @Input() allowInput = true;
  @Input() inline = false;
  @Input() defaultDate?: Date | string | Date[];
  @Input() required = false;

  // Output events
  @Output() dateChange = new EventEmitter<Date | Date[] | null>();
  @Output() dateOpen = new EventEmitter<void>();
  @Output() dateClose = new EventEmitter<void>();

  private flatpickrInstance?: FlatpickrInstance;
  private onChange: (value: any) => void = () => {};
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};
  private internalValue: Date | Date[] | null = null;
  
  // ✅ FIX: Flag per inizializzazione ritardata
  private isInitialized = false;
  private pendingValue: any = null;

  constructor(
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone // ✅ Aggiungi NgZone
  ) {}

  ngOnInit(): void {
  }

  ngAfterViewInit(): void {
    // E FUORI dalla Angular Zone per evitare conflitti
    this.ngZone.runOutsideAngular(() => {
      setTimeout(() => {
        this.initFlatpickr();
        this.isInitialized = true;
        
        // ✅ Applica valore pending se esiste
        if (this.pendingValue !== null) {
          this.writeValue(this.pendingValue);
          this.pendingValue = null;
        }
      }, 100); // ✅ Ritardo per assicurarsi che il DOM sia pronto
    });
  }

  ngOnDestroy(): void {
    this.destroyFlatpickr();
  }

  private initFlatpickr(): void {
    if (!this.flatpickrInput || !this.flatpickrInput.nativeElement) {
      console.warn('Flatpickr input element not ready');
      return;
    }

    const config: any = {
      dateFormat: this.dateFormat,
      locale: Italian,
      allowInput: this.allowInput,
      disableMobile: true,
      time_24hr: this.timeFormat24h,
      enableTime: this.enableTime,
      inline: this.inline,
      mode: this.mode,
      
      // ✅ FIX: Non bloccare eventi click
      clickOpens: true,
      
      appendTo: undefined, // Lascia default (document.body)
      
      ignoredFocusElements: [],
      
      prevArrow: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>',
      nextArrow: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>',
      
      onChange: (selectedDates: Date[], dateStr: string, instance: FlatpickrInstance) => {
        this.ngZone.run(() => {
          this.handleDateChange(selectedDates);
        });
      },
      
      onOpen: () => {
        this.ngZone.run(() => {
          this.dateOpen.emit();
        });
      },
      
      onClose: (selectedDates: Date[], dateStr: string, instance: FlatpickrInstance) => {
        this.ngZone.run(() => {
          this.onTouched();
          this.dateClose.emit();
          
          setTimeout(() => {
            this.onValidatorChange();
            this.cdr.markForCheck();
          }, 50);
        });
      },
      
      onReady: (selectedDates: Date[], dateStr: string, instance: FlatpickrInstance) => {
        this.ngZone.run(() => {
          // ✅ Imposta z-index alto per calendar
          const calendarContainer = instance.calendarContainer;
          if (calendarContainer) {
            calendarContainer.style.zIndex = '9999';
          }
        });
      }
    };

    if (this.minDate) config.minDate = this.minDate;
    if (this.maxDate) config.maxDate = this.maxDate;
    if (this.defaultDate) config.defaultDate = this.defaultDate;

    try {
      this.flatpickrInstance = flatpickr(this.flatpickrInput.nativeElement, config);
      
      // ✅ FIX: Previeni conflitti con form validation
      this.flatpickrInput.nativeElement.addEventListener('blur', (e) => {
        // Non fare nulla - lascia gestire a onClose di Flatpickr
        e.stopImmediatePropagation();
      }, true);
      
    } catch (error) {
      console.error('Error initializing Flatpickr:', error);
    }
  }

  private handleDateChange(selectedDates: Date[]): void {
    let value: Date | Date[] | null = null;

    if (this.mode === 'single') {
      value = selectedDates[0] || null;
    } else if (this.mode === 'range') {
      value = selectedDates.length === 2 ? selectedDates : null;
    } else if (this.mode === 'multiple') {
      value = selectedDates.length > 0 ? selectedDates : null;
    }

    this.internalValue = value;
    
    // ✅ FIX: Notifica Angular SOLO del cambio valore
    this.onChange(value);
    this.dateChange.emit(value);
    
    this.cdr.markForCheck();
  }

  private destroyFlatpickr(): void {
    if (this.flatpickrInstance) {
      try {
        this.flatpickrInstance.destroy();
      } catch (error) {
        console.warn('Error destroying Flatpickr:', error);
      }
      this.flatpickrInstance = undefined;
    }
  }

  // ==================== ControlValueAccessor ====================
  writeValue(value: Date | Date[] | string | null): void {
    // ✅ FIX: Se Flatpickr non è ancora pronto, salva valore
    if (!this.isInitialized) {
      this.pendingValue = value;
      return;
    }

    if (value instanceof Date) {
      this.internalValue = value;
    } else if (Array.isArray(value)) {
      this.internalValue = value;
    } else if (typeof value === 'string') {
      this.internalValue = new Date(value);
    } else {
      this.internalValue = null;
    }

    if (this.flatpickrInstance) {
      try {
        // ✅ triggerChange = false per evitare loop
        this.flatpickrInstance.setDate(value as any, false);
      } catch (error) {
        console.warn('Error setting Flatpickr date:', error);
      }
    }
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
    
    if (this.flatpickrInstance) {
      if (isDisabled) {
        this.flatpickrInstance.input.setAttribute('disabled', 'true');
      } else {
        this.flatpickrInstance.input.removeAttribute('disabled');
      }
    }
  }

  // ==================== Validator ====================
  validate(control: AbstractControl): ValidationErrors | null {
    const value = control.value || this.internalValue;

    if (this.required && !value) {
      return { required: true };
    }

    if (this.required && value instanceof Date && isNaN(value.getTime())) {
      return { required: true };
    }

    return null;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  // ==================== Public Methods ====================
  public open(): void {
    this.flatpickrInstance?.open();
  }

  public close(): void {
    this.flatpickrInstance?.close();
  }

  public clear(): void {
    this.internalValue = null;
    this.flatpickrInstance?.clear();
    this.onChange(null);
    this.onValidatorChange();
    this.dateChange.emit(null);
  }

  public setDate(date: Date | Date[] | string): void {
    this.flatpickrInstance?.setDate(date as any);
  }

  public getSelectedDates(): Date[] {
    return this.flatpickrInstance?.selectedDates || [];
  }
}