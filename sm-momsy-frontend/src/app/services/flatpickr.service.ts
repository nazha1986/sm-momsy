// src/app/services/flatpickr.service.ts
import { Injectable } from '@angular/core';
import flatpickr from 'flatpickr';
import { Italian } from 'flatpickr/dist/l10n/it';
import type { Instance as FlatpickrInstance } from 'flatpickr/dist/types/instance';
import { DateUtils } from '../utils/date-utils';

export interface FlatpickrConfig {
  dateFormat?: string;
  enableTime?: boolean;
  time_24hr?: boolean;
  minDate?: Date | string;
  maxDate?: Date | string;
  mode?: 'single' | 'range' | 'multiple';
  allowInput?: boolean;
  inline?: boolean;
  defaultDate?: Date | string | Date[];
  disable?: any;
  onChange?: (selectedDates: Date[], dateStr: string, instance: FlatpickrInstance) => void;
  onOpen?: () => void;
  onClose?: () => void;
}

@Injectable({
  providedIn: 'root'
})
export class FlatpickrService {
  private instances: Map<string, FlatpickrInstance> = new Map();

  constructor() {
    this.setupThemeObserver();
  }

  /**
   * Configurazione predefinita
   */
  private get defaultConfig(): any {
    return {
      dateFormat: 'd/m/Y',
      locale: Italian,
      allowInput: false,
      disableMobile: true,
      prevArrow: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>',
      nextArrow: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>',
      time_24hr: true
    };
  }

  /**
   * Inizializza un singolo datepicker
   */
  init(
    element: HTMLElement | string,
    config: FlatpickrConfig = {}
  ): FlatpickrInstance | null {
    const el = typeof element === 'string' 
      ? document.querySelector(element) as HTMLElement 
      : element;

    if (!el) {
      console.error('FlatpickrService: Element not found');
      return null;
    }

    // Merge configurazioni
    const mergedConfig = {
      ...this.defaultConfig,
      ...config
    };

    // Aggiungi wrapper con icona se non esiste
    this.wrapWithIcon(el);

    // Inizializza flatpickr
    const instance = flatpickr(el, mergedConfig);

    // Salva l'istanza
    const key = el.id || this.generateId();
    this.instances.set(key, instance);

    return instance;
  }

  /**
   * Inizializza un range datepicker
   */
  initRange(
    fromElement: HTMLElement | string,
    toElement: HTMLElement | string,
    config: FlatpickrConfig = {}
  ): { from: FlatpickrInstance; to: FlatpickrInstance } | null {
    const fromEl = typeof fromElement === 'string'
      ? document.querySelector(fromElement) as HTMLElement
      : fromElement;

    const toEl = typeof toElement === 'string'
      ? document.querySelector(toElement) as HTMLElement
      : toElement;

    if (!fromEl || !toEl) {
      console.error('FlatpickrService: Elements not found for range');
      return null;
    }

    // Variabile per l'istanza "to" (dichiarata prima per essere accessibile)
    let toInstance: FlatpickrInstance | null = null;

    // Istanza "from"
    const fromInstance = this.init(fromEl, {
      ...config,
      onChange: (selectedDates, dateStr, instance) => {
        if (selectedDates[0] && toInstance) {
          toInstance.set('minDate', selectedDates[0]);
        }
        if (config.onChange) {
          config.onChange(selectedDates, dateStr, instance);
        }
      }
    });

    // Istanza "to"
    toInstance = this.init(toEl, {
      ...config,
      onChange: (selectedDates, dateStr, instance) => {
        if (selectedDates[0] && fromInstance) {
          fromInstance.set('maxDate', selectedDates[0]);
        }
        if (config.onChange) {
          config.onChange(selectedDates, dateStr, instance);
        }
      }
    });

    if (!fromInstance || !toInstance) return null;

    return { from: fromInstance, to: toInstance };
  }

  /**
   * Inizializza tutti gli input[type="date"] nella pagina
   */
  initAll(config: FlatpickrConfig = {}): void {
    const dateInputs = document.querySelectorAll('input[type="date"]');
    
    dateInputs.forEach((input: any) => {
      input.type = 'text';
      this.init(input, config);
    });
  }

  /**
   * Inizializza range comuni per ID predefiniti
   */
  initCommonRanges(config: FlatpickrConfig = {}): void {
    // Data Creazione
    if (document.getElementById('created-from') && document.getElementById('created-to')) {
      this.initRange('#created-from', '#created-to', config);
    }

    // Ultima Attività
    if (document.getElementById('activity-from') && document.getElementById('activity-to')) {
      this.initRange('#activity-from', '#activity-to', config);
    }

    // Date generiche
    if (document.getElementById('date-from') && document.getElementById('date-to')) {
      this.initRange('#date-from', '#date-to', config);
    }
  }

  /**
   * Ottiene un'istanza per ID
   */
  getInstance(id: string): FlatpickrInstance | null {
    return this.instances.get(id) || null;
  }

  /**
   * Aggiorna tutte le istanze
   */
  updateAll(): void {
    this.instances.forEach(instance => {
      if (instance && typeof instance.redraw === 'function') {
        instance.redraw();
      }
    });
  }

  /**
   * Distrugge un'istanza
   */
  destroy(id: string): void {
    const instance = this.instances.get(id);
    if (instance) {
      instance.destroy();
      this.instances.delete(id);
    }
  }

  /**
   * Distrugge tutte le istanze
   */
  destroyAll(): void {
    this.instances.forEach(instance => {
      if (instance && typeof instance.destroy === 'function') {
        instance.destroy();
      }
    });
    this.instances.clear();
  }

  /**
   * Aggiungi wrapper con icona
   */
  private wrapWithIcon(element: HTMLElement): void {
    // Correzione: Cast esplicito a HTMLElement e controllo più robusto
    const parent = element.parentNode as HTMLElement;
    if (parent && !parent.classList?.contains('datepicker-wrapper')) {
      const wrapper = document.createElement('div');
      wrapper.className = 'datepicker-wrapper';

      const icon = document.createElement('span');
      icon.className = 'datepicker-icon';
      icon.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';

      parent.insertBefore(wrapper, element);
      wrapper.appendChild(element);
      wrapper.appendChild(icon);
    }
  }

  /**
   * Genera ID casuale
   */
  private generateId(): string {
    return 'flatpickr_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
  }

  /**
   * Osserva i cambiamenti del tema
   */
  private setupThemeObserver(): void {
    const observer = new MutationObserver(mutations => {
      mutations.forEach(mutation => {
        if (mutation.attributeName === 'data-theme') {
          this.updateAll();
        }
      });
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });
  }
}


/**
 * Service per gestione festività italiane
 */
@Injectable({
  providedIn: 'root'
})
export class ItalianHolidaysService {
  private holidays: Date[] = [];

  constructor() {
    this.initializeHolidays();
  }

  private initializeHolidays() {
    const year = new Date().getFullYear();
    
    // Festività fisse
    this.holidays = [
      new Date(year, 0, 1),   // Capodanno
      new Date(year, 0, 6),   // Epifania
      new Date(year, 3, 25),  // Liberazione
      new Date(year, 4, 1),   // Festa del Lavoro
      new Date(year, 5, 2),   // Festa della Repubblica
      new Date(year, 7, 15),  // Ferragosto
      new Date(year, 10, 1),  // Tutti i Santi
      new Date(year, 11, 8),  // Immacolata
      new Date(year, 11, 25), // Natale
      new Date(year, 11, 26)  // Santo Stefano
    ];

    // Aggiungi Pasqua e Pasquetta (calcolo semplificato)
    const easter = this.calculateEaster(year);
    this.holidays.push(easter);
    this.holidays.push(DateUtils.addDays(easter, 1));
  }

  private calculateEaster(year: number): Date {
    // Algoritmo di Gauss per calcolare la Pasqua
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    
    return new Date(year, month - 1, day);
  }

  isHoliday(date: Date): boolean {
    return this.holidays.some(holiday =>
      holiday.getDate() === date.getDate() &&
      holiday.getMonth() === date.getMonth() &&
      holiday.getFullYear() === date.getFullYear()
    );
  }

  getHolidayName(date: Date): string | null {
    const holidayNames: { [key: string]: string } = {
      '1-1': 'Capodanno',
      '6-1': 'Epifania',
      '25-4': 'Festa della Liberazione',
      '1-5': 'Festa del Lavoro',
      '2-6': 'Festa della Repubblica',
      '15-8': 'Ferragosto',
      '1-11': 'Tutti i Santi',
      '8-12': 'Immacolata Concezione',
      '25-12': 'Natale',
      '26-12': 'Santo Stefano'
    };

    const key = `${date.getDate()}-${date.getMonth() + 1}`;
    return holidayNames[key] || null;
  }

  getDisableFunction() {
    return (date: Date) => {
      return this.isHoliday(date) || date.getDay() === 0 || date.getDay() === 6;
    };
  }
}