import { AbstractControl, ValidationErrors } from "@angular/forms";

/**
 * Validatori Custom per Date
 */
export class DateValidators {
  static futureDate(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const selectedDate = new Date(control.value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return selectedDate >= today ? null : { futureDate: true };
  }

  static workingDay(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const date = new Date(control.value);
    const day = date.getDay();
    return day !== 0 && day !== 6 ? null : { workingDay: true };
  }

  static minDateRange(minDays: number) {
    return (control: AbstractControl): ValidationErrors | null => {
      const dates = control.value as Date[];
      if (!dates || dates.length !== 2) return null;
      const diff = dates[1].getTime() - dates[0].getTime();
      const daysDiff = Math.floor(diff / (1000 * 60 * 60 * 24));
      return daysDiff >= minDays ? null : { minDateRange: { required: minDays, actual: daysDiff } };
    };
  }
}