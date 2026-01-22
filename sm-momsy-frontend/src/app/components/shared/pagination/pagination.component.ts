// src/app/components/shared/pagination/pagination.component.ts

import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';

/**
 * Pagination Component
 * 
 * Componente riutilizzabile per la paginazione.
 * 
 * @example
 * // Paginazione base
 * <app-pagination 
 *   [totalItems]="100"
 *   [itemsPerPage]="10"
 *   [currentPage]="1"
 *   (pageChange)="onPageChange($event)">
 * </app-pagination>
 * 
 * @example
 * // Paginazione con ellipsis
 * <app-pagination 
 *   [totalItems]="200"
 *   [itemsPerPage]="10"
 *   [currentPage]="5"
 *   [showEllipsis]="true"
 *   [visiblePages]="5"
 *   (pageChange)="onPageChange($event)">
 * </app-pagination>
 * 
 * @example
 * // Paginazione con stile personalizzato
 * <app-pagination 
 *   [totalItems]="50"
 *   [itemsPerPage]="5"
 *   [currentPage]="1"
 *   size="lg"
 *   style="pill"
 *   variant="success"
 *   (pageChange)="onPageChange($event)">
 * </app-pagination>
 */
@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  template: `
    <nav class="pagination-wrapper">
      <ul [class]="paginationClasses">
        <!-- Previous Button -->
        <li class="pagination-item pagination-prev" [class.disabled]="currentPage === 1">
          <a 
            href="#" 
            class="pagination-link"
            [attr.aria-label]="texts.prev"
            (click)="onPrevClick($event)">
            <i-feather name="chevron-left" class="icon"></i-feather>
          </a>
        </li>

        <!-- First Page -->
        <li 
          *ngIf="showEllipsis && visibleRange.startPage > 1"
          class="pagination-item"
          [class.active]="currentPage === 1">
          <a 
            href="#" 
            class="pagination-link"
            (click)="goToPage($event, 1)">
            1
          </a>
        </li>

        <!-- Ellipsis Start -->
        <li 
          *ngIf="showEllipsis && visibleRange.startPage > 2"
          class="pagination-item pagination-ellipsis">
          <span>...</span>
        </li>

        <!-- Visible Pages -->
        <li 
          *ngFor="let page of visiblePages"
          class="pagination-item"
          [class.active]="currentPage === page">
          <a 
            href="#" 
            class="pagination-link"
            (click)="goToPage($event, page)">
            {{ page }}
          </a>
        </li>

        <!-- Ellipsis End -->
        <li 
          *ngIf="showEllipsis && visibleRange.endPage < totalPages - 1"
          class="pagination-item pagination-ellipsis">
          <span>...</span>
        </li>

        <!-- Last Page -->
        <li 
          *ngIf="showEllipsis && visibleRange.endPage < totalPages"
          class="pagination-item"
          [class.active]="currentPage === totalPages">
          <a 
            href="#" 
            class="pagination-link"
            (click)="goToPage($event, totalPages)">
            {{ totalPages }}
          </a>
        </li>

        <!-- Next Button -->
        <li 
          class="pagination-item pagination-next" 
          [class.disabled]="currentPage === totalPages || totalPages === 0">
          <a 
            href="#" 
            class="pagination-link"
            [attr.aria-label]="texts.next"
            (click)="onNextClick($event)">
            <i-feather name="chevron-right" class="icon"></i-feather>
          </a>
        </li>
      </ul>
    </nav>
  `,
  styleUrls: ['./pagination.component.scss']
})
export class PaginationComponent implements OnInit, OnChanges {
  /** Numero totale di elementi */
  @Input() totalItems: number = 0;

  /** Elementi per pagina */
  @Input() itemsPerPage: number = 10;

  /** Pagina corrente */
  @Input() currentPage: number = 1;

  /** Mostra ellipsis per pagine nascoste */
  @Input() showEllipsis: boolean = true;

  /** Numero di pagine visibili al centro */
  @Input() visiblePagesCount: number = 5;

  /** Dimensione: 'sm' | 'md' | 'lg' */
  @Input() size: 'sm' | 'lg' | '' = '';

  /** Stile: 'compact' | 'pill' | 'borderless' */
  @Input() style: 'compact' | 'pill' | 'borderless' | '' = '';

  /** Variante colore */
  @Input() variant: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'dark' | '' = '';

  /** Testi personalizzati */
  @Input() texts: { prev: string; next: string } = { prev: 'Previous', next: 'Next' };

  /** Evento emesso al cambio pagina */
  @Output() pageChange = new EventEmitter<number>();

  totalPages: number = 0;
  visiblePages: number[] = [];
  visibleRange: { startPage: number; endPage: number } = { startPage: 1, endPage: 1 };
  paginationClasses: string = '';

  ngOnInit(): void {
    this.calculatePages();
    this.updateClasses();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['totalItems'] || changes['itemsPerPage'] || changes['currentPage']) {
      this.calculatePages();
    }
    this.updateClasses();
  }

  private calculatePages(): void {
    this.totalPages = Math.ceil(this.totalItems / this.itemsPerPage);
    this.calculateVisibleRange();
    this.generateVisiblePages();
  }

  private calculateVisibleRange(): void {
    const halfVisible = Math.floor(this.visiblePagesCount / 2);
    let startPage = Math.max(this.currentPage - halfVisible, 1);
    let endPage = Math.min(startPage + this.visiblePagesCount - 1, this.totalPages);

    if (endPage - startPage + 1 < this.visiblePagesCount && startPage > 1) {
      startPage = Math.max(endPage - this.visiblePagesCount + 1, 1);
    }

    this.visibleRange = { startPage, endPage };
  }

  private generateVisiblePages(): void {
    if (this.showEllipsis) {
      this.visiblePages = Array.from(
        { length: this.visibleRange.endPage - this.visibleRange.startPage + 1 },
        (_, i) => this.visibleRange.startPage + i
      );
    } else {
      this.visiblePages = Array.from({ length: this.totalPages }, (_, i) => i + 1);
    }
  }

  private updateClasses(): void {
    const classList = ['pagination'];
    
    if (this.size) {
      classList.push(`pagination--${this.size}`);
    }
    
    if (this.style) {
      classList.push(`pagination--${this.style}`);
    }
    
    if (this.variant) {
      classList.push(`pagination--${this.variant}`);
    }

    this.paginationClasses = classList.join(' ');
  }

  goToPage(event: Event, page: number): void {
    event.preventDefault();
    
    if (page < 1 || page > this.totalPages || page === this.currentPage) {
      return;
    }

    this.currentPage = page;
    this.calculatePages();
    this.pageChange.emit(page);
  }

  onPrevClick(event: Event): void {
    event.preventDefault();
    if (this.currentPage > 1) {
      this.goToPage(event, this.currentPage - 1);
    }
  }

  onNextClick(event: Event): void {
    event.preventDefault();
    if (this.currentPage < this.totalPages) {
      this.goToPage(event, this.currentPage + 1);
    }
  }
}