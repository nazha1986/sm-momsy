// src/app/components/shared/pagination/pagination-info.component.ts

import { Component, Input, Output, EventEmitter, OnInit, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PaginationComponent } from './pagination.component';

/**
 * Pagination Info Component
 * 
 * Componente wrapper che include paginazione, info e selettore page size.
 * 
 * @example
 * // Paginazione completa con info
 * <app-pagination-info
 *   [totalItems]="100"
 *   [itemsPerPage]="10"
 *   [currentPage]="1"
 *   [showInfo]="true"
 *   [showPageSize]="true"
 *   [pageSizeOptions]="[10, 25, 50, 100]"
 *   (pageChange)="onPageChange($event)"
 *   (pageSizeChange)="onPageSizeChange($event)">
 * </app-pagination-info>
 */
@Component({
  selector: 'app-pagination-info',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center">
      
        <!-- Info Text -->
        <div class="pagination-info" *ngIf="showInfo">
          {{ getInfoText() }}
        </div>

        <!-- Right Container -->
        <div class="pagination-wrapper">
        <div class="pagination-size d-none d-md-flex">
          <!-- Page Size Selector -->
          <div class="pagination-size" *ngIf="showPageSize">
            <span class="size-label">{{ texts.show }}</span>
            <select 
              class="form-control form-control-sm"
              [(ngModel)]="itemsPerPage"
              (change)="onPageSizeChanged()">
              <option *ngFor="let option of pageSizeOptions" [value]="option">
                {{ option }}
              </option>
            </select>
            <span class="size-label">{{ texts.entries }}</span>
          </div>

          <!-- Pagination -->
          <app-pagination
            [totalItems]="totalItems"
            [itemsPerPage]="itemsPerPage"
            [currentPage]="currentPage"
            [showEllipsis]="showEllipsis"
            [visiblePagesCount]="visiblePagesCount"
            [size]="size"
            [style]="style"
            [variant]="variant"
            [texts]="{ prev: texts.prev, next: texts.next }"
            (pageChange)="onPageChanged($event)">
          </app-pagination>
        </div>
        </div>
    </div>
  `,
  styleUrls: ['./pagination-info.component.scss']
})
export class PaginationInfoComponent implements OnInit, OnChanges {
  @Input() totalItems: number = 0;
  @Input() itemsPerPage: number = 10;
  @Input() currentPage: number = 1;
  @Input() showInfo: boolean = true;
  @Input() showPageSize: boolean = true;
  @Input() pageSizeOptions: number[] = [10, 25, 50, 100];
  @Input() showEllipsis: boolean = true;
  @Input() visiblePagesCount: number = 5;
  @Input() size: 'sm' | 'lg' | '' = '';
  @Input() style: 'compact' | 'pill' | 'borderless' | '' = '';
  @Input() variant: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'dark' | '' = '';
  
  @Input() texts: {
    show: string;
    entries: string;
    showing: string;
    to: string;
    of: string;
    prev: string;
    next: string;
  } = {
    show: 'Show',
    entries: 'entries',
    showing: 'Showing',
    to: 'to',
    of: 'of',
    prev: 'Previous',
    next: 'Next'
  };

  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();

  ngOnInit(): void {}

  ngOnChanges(): void {}

  getInfoText(): string {
    const start = this.totalItems === 0 ? 0 : (this.currentPage - 1) * this.itemsPerPage + 1;
    const end = Math.min(this.currentPage * this.itemsPerPage, this.totalItems);
    return `${this.texts.showing} ${start} ${this.texts.to} ${end} ${this.texts.of} ${this.totalItems} ${this.texts.entries}`;
  }

  onPageChanged(page: number): void {
    this.currentPage = page;
    this.pageChange.emit(page);
  }

  onPageSizeChanged(): void {
    this.currentPage = 1; // Reset to first page
    this.pageSizeChange.emit(this.itemsPerPage);
  }
}