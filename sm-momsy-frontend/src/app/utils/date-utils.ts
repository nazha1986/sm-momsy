// ============================================
// FLATPICKR UTILITIES & HELPERS
// Funzioni di utilità per lavorare con date
// ============================================

/**
 * Utility class per formattazione e manipolazione date
 */
export class DateUtils {
  /**
   * Formatta una data in formato italiano
   */
  static formatItalian(date: Date | null): string {
    if (!date) return '';
    return new Intl.DateTimeFormat('it-IT').format(date);
  }

  /**
   * Formatta una data con ora in formato italiano
   */
  static formatItalianWithTime(date: Date | null): string {
    if (!date) return '';
    return new Intl.DateTimeFormat('it-IT', {
      dateStyle: 'short',
      timeStyle: 'short'
    }).format(date);
  }

  /**
   * Calcola la differenza in giorni tra due date
   */
  static daysDiff(date1: Date, date2: Date): number {
    const diff = Math.abs(date2.getTime() - date1.getTime());
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  /**
   * Verifica se una data è un giorno lavorativo
   */
  static isWorkingDay(date: Date): boolean {
    const day = date.getDay();
    return day !== 0 && day !== 6;
  }

  /**
   * Ottieni il prossimo giorno lavorativo
   */
  static getNextWorkingDay(date: Date): Date {
    const next = new Date(date);
    next.setDate(next.getDate() + 1);
    
    while (!this.isWorkingDay(next)) {
      next.setDate(next.getDate() + 1);
    }
    
    return next;
  }

  /**
   * Verifica se una data è oggi
   */
  static isToday(date: Date): boolean {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  }

  /**
   * Ottieni l'inizio del mese
   */
  static getStartOfMonth(date: Date = new Date()): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  /**
   * Ottieni la fine del mese
   */
  static getEndOfMonth(date: Date = new Date()): Date {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0);
  }

  /**
   * Ottieni l'inizio della settimana (Lunedì)
   */
  static getStartOfWeek(date: Date = new Date()): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  }

  /**
   * Ottieni la fine della settimana (Domenica)
   */
  static getEndOfWeek(date: Date = new Date()): Date {
    const start = this.getStartOfWeek(date);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    return end;
  }

  /**
   * Aggiungi giorni a una data
   */
  static addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  /**
   * Aggiungi mesi a una data
   */
  static addMonths(date: Date, months: number): Date {
    const result = new Date(date);
    result.setMonth(result.getMonth() + months);
    return result;
  }

  /**
   * Converti stringa in Date
   */
  static parseDate(dateString: string, format: string = 'dd/mm/yyyy'): Date | null {
    if (!dateString) return null;
    
    try {
      const parts = dateString.split('/');
      if (parts.length !== 3) return null;
      
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const year = parseInt(parts[2], 10);
      
      const date = new Date(year, month, day);
      return isNaN(date.getTime()) ? null : date;
    } catch {
      return null;
    }
  }

  /**
   * Verifica se un anno è bisestile
   */
  static isLeapYear(year: number): boolean {
    return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
  }

  /**
   * Ottieni il numero di giorni in un mese
   */
  static getDaysInMonth(month: number, year: number): number {
    return new Date(year, month + 1, 0).getDate();
  }
  /**
   * Preset per selezione data nascita
   */
  static birthDate() {
    const maxDate = new Date();
    maxDate.setFullYear(maxDate.getFullYear() - 18);
    
    const minDate = new Date();
    minDate.setFullYear(minDate.getFullYear() - 100);

    return {
      dateFormat: 'd/m/Y',
      maxDate: maxDate,
      minDate: minDate,
      defaultDate: maxDate
    };
  }

  /**
   * Preset per appuntamenti (solo giorni lavorativi futuri)
   */
  static appointment() {
    return {
      dateFormat: 'd/m/Y H:i',
      enableTime: true,
      minDate: 'today',
      disable: [
        (date: Date) => {
          return date.getDay() === 0 || date.getDay() === 6;
        }
      ],
      minTime: '09:00',
      maxTime: '18:00'
    };
  }

  /**
   * Preset per range di date reporting
   */
  static reportRange() {
    return {
      mode: 'range' as const,
      dateFormat: 'd/m/Y',
      maxDate: 'today',
      defaultDate: [
        DateUtils.getStartOfMonth(),
        new Date()
      ]
    };
  }

  /**
   * Preset per selezione ferie
   */
  static vacation() {
    return {
      mode: 'multiple' as const,
      dateFormat: 'd/m/Y',
      minDate: 'today',
      disable: [
        (date: Date) => {
          // Disabilita weekend
          return date.getDay() === 0 || date.getDay() === 6;
        }
      ]
    };
  }

  /**
   * Preset per scadenze
   */
  static deadline() {
    return {
      dateFormat: 'd/m/Y',
      minDate: 'today',
      defaultDate: DateUtils.addDays(new Date(), 7)
    };
  }
}
