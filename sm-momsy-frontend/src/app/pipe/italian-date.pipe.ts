/**
 * Pipe personalizzata per formattazione date italiane
 */
import { Pipe, PipeTransform } from '@angular/core';
import { DateUtils } from '../utils/date-utils';

@Pipe({
  name: 'italianDate',
  standalone: true
})
export class ItalianDatePipe implements PipeTransform {
  transform(value: Date | string | null, includeTime: boolean = false): string {
    if (!value) return '';
    
    const date = typeof value === 'string' ? new Date(value) : value;
    
    if (includeTime) {
      return DateUtils.formatItalianWithTime(date);
    }
    
    return DateUtils.formatItalian(date);
  }
}
