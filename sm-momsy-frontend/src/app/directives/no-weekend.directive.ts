/**
 * Direttiva per disabilitare weekend nei datepicker
 */
import { Directive, ElementRef, OnInit } from '@angular/core';
import flatpickr from 'flatpickr';

@Directive({
  selector: '[appNoWeekends]',
  standalone: true
})
export class NoWeekendsDirective implements OnInit {
  constructor(private el: ElementRef) {}

  ngOnInit() {
    flatpickr(this.el.nativeElement, {
      disable: [
        (date) => {
          // Disabilita sabato (6) e domenica (0)
          return date.getDay() === 0 || date.getDay() === 6;
        }
      ]
    });
  }
}