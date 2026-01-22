// src/app/components/shared/pagination/simple-pager.component.ts

import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';

/**
 * Simple Pager Component
 * 
 * Paginatore semplice con solo pulsanti Previous/Next.
 * 
 * @example
 * <app-simple-pager
 *   [totalPages]="10"
 *   [currentPage]="1"
 *   [showStatus]="true"
 *   (pageChange)="onPageChange($event)">
 * </app-simple-pager>
 */
@Component({
  selector: 'app-simple-pager',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  template: `
    <div class="text-center mb-3" *ngIf="showStatus">
      Page {{ currentPage }} of {{ totalPages }}
    </div>
    
    <ul class="pager">
      <li class="pager__item" [class.disabled]="currentPage === 1">
        <a 
          href="#" 
          class="pager__link pager__link--prev"
          (click)="onPrevClick($event)">
          <i-feather name="arrow-left" class="icon"></i-feather>
          {{ prevText }}
        </a>
      </li>
      <li class="pager__item" [class.disabled]="currentPage === totalPages || totalPages === 0">
        <a 
          href="#" 
          class="pager__link pager__link--next"
          (click)="onNextClick($event)">
          {{ nextText }}
          <i-feather name="arrow-right" class="icon"></i-feather>
        </a>
      </li>
    </ul>
  `,
  styleUrls: ['./simple-pager.component.scss']
})
export class SimplePagerComponent {
  @Input() totalPages: number = 1;
  @Input() currentPage: number = 1;
  @Input() showStatus: boolean = true;
  @Input() prevText: string = 'Previous';
  @Input() nextText: string = 'Next';
  
  @Output() pageChange = new EventEmitter<number>();

  onPrevClick(event: Event): void {
    event.preventDefault();
    if (this.currentPage > 1) {
      this.currentPage--;
      this.pageChange.emit(this.currentPage);
    }
  }

  onNextClick(event: Event): void {
    event.preventDefault();
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.pageChange.emit(this.currentPage);
    }
  }
}