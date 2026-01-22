import { Component, OnInit } from "@angular/core";
import { FlatpickrService, ItalianHolidaysService } from "../../../services/flatpickr.service";

/**
 * Esempio di utilizzo con holidays
 */
@Component({
  selector: 'app-work-date-picker',
  template: `
    <app-datepicker
      [(ngModel)]="workDate"
      placeholder="Seleziona data lavorativa"
      [minDate]="today"
    ></app-datepicker>
  `
})
export class WorkDatePickerComponent implements OnInit {
  today = new Date();
  workDate: Date | null = null;

  constructor(
    private flatpickrService: FlatpickrService,
    private holidays: ItalianHolidaysService 
  ) {}

  ngOnInit() {
    // Usa il service per inizializzare con festività
    setTimeout(() => {
      const element = document.querySelector('input');
      if (element) {
        this.flatpickrService.init(element, {
          disable: [this.holidays.getDisableFunction()]
        });
      }
    });
  }
}