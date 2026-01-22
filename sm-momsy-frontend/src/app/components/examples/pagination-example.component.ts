// esempio-pagination.component.ts

import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PaginationComponent } from '../shared/pagination/pagination.component';
import { PaginationInfoComponent } from '../shared/pagination/pagination-info.component';
import { SimplePagerComponent } from '../shared/pagination/simple-pager.component';
import { LoadMoreComponent } from '../shared/pagination/load-more.component';

@Component({
  selector: 'app-pagination-example',
  standalone: true,
  imports: [
    CommonModule,
    PaginationComponent,
    PaginationInfoComponent,
    SimplePagerComponent,
    LoadMoreComponent
  ],
  template: `
    <div class="container">
      <h2>Pagination Esempi</h2>
      
      <!-- Paginazione Base -->
      <div class="mb-4">
        <h3>Paginazione Base</h3>
        <app-pagination 
          [totalItems]="totalItems"
          [itemsPerPage]="itemsPerPage"
          [currentPage]="currentPage"
          (pageChange)="onPageChange($event)">
        </app-pagination>
      </div>

      <!-- Paginazione con Info -->
      <div class="mb-4">
        <h3>Paginazione con Info e Page Size</h3>
        <app-pagination-info
          [totalItems]="totalItems"
          [itemsPerPage]="itemsPerPage"
          [currentPage]="currentPage"
          [showInfo]="true"
          [showPageSize]="true"
          [pageSizeOptions]="[10, 25, 50, 100]"
          (pageChange)="onPageChange($event)"
          (pageSizeChange)="onPageSizeChange($event)">
        </app-pagination-info>
      </div>

      <!-- Paginazione con Ellipsis -->
      <div class="mb-4">
        <h3>Paginazione con Ellipsis</h3>
        <app-pagination 
          [totalItems]="200"
          [itemsPerPage]="10"
          [currentPage]="currentPageEllipsis"
          [showEllipsis]="true"
          [visiblePagesCount]="3"
          (pageChange)="onPageChangeEllipsis($event)">
        </app-pagination>
      </div>

      <!-- Paginazione Stili -->
      <div class="mb-4">
        <h3>Paginazione Stili</h3>
        
        <h4>Compact</h4>
        <app-pagination 
          [totalItems]="50"
          [itemsPerPage]="10"
          [currentPage]="1"
          style="compact">
        </app-pagination>
        
        <h4 class="mt-3">Pill</h4>
        <app-pagination 
          [totalItems]="50"
          [itemsPerPage]="10"
          [currentPage]="1"
          style="pill">
        </app-pagination>
        
        <h4 class="mt-3">Borderless</h4>
        <app-pagination 
          [totalItems]="50"
          [itemsPerPage]="10"
          [currentPage]="1"
          style="borderless">
        </app-pagination>
      </div>

      <!-- Paginazione Colori -->
      <div class="mb-4">
        <h3>Paginazione Varianti Colore</h3>
        
        <app-pagination 
          [totalItems]="50"
          [itemsPerPage]="10"
          [currentPage]="1"
          variant="success"
          class="mb-2">
        </app-pagination>
        
        <app-pagination 
          [totalItems]="50"
          [itemsPerPage]="10"
          [currentPage]="1"
          variant="danger"
          class="mb-2">
        </app-pagination>
        
        <app-pagination 
          [totalItems]="50"
          [itemsPerPage]="10"
          [currentPage]="1"
          variant="warning">
        </app-pagination>
      </div>

      <!-- Simple Pager -->
      <div class="mb-4">
        <h3>Simple Pager</h3>
        <app-simple-pager
          [totalPages]="10"
          [currentPage]="pagerPage"
          [showStatus]="true"
          (pageChange)="onPagerPageChange($event)">
        </app-simple-pager>
      </div>

      <!-- Load More -->
      <div class="mb-4">
        <h3>Load More</h3>
        <app-load-more
          [totalItems]="100"
          [loadedItems]="loadedItems"
          [loading]="isLoading"
          [showStatus]="true"
          (loadMore)="onLoadMore()">
        </app-load-more>
      </div>
    </div>
  `
})
export class PaginationExampleComponent {
  // Paginazione base
  totalItems = 100;
  itemsPerPage = 10;
  currentPage = 1;

  // Paginazione con ellipsis
  currentPageEllipsis = 5;

  // Simple pager
  pagerPage = 1;

  // Load more
  loadedItems = 20;
  isLoading = false;

  onPageChange(page: number): void {
    this.currentPage = page;
    console.log('Pagina corrente:', page);
    // Qui caricheresti i dati per la nuova pagina
  }

  onPageSizeChange(pageSize: number): void {
    this.itemsPerPage = pageSize;
    this.currentPage = 1; // Reset alla prima pagina
    console.log('Items per pagina:', pageSize);
    // Qui ricaricheresti i dati con la nuova dimensione
  }

  onPageChangeEllipsis(page: number): void {
    this.currentPageEllipsis = page;
    console.log('Pagina corrente (ellipsis):', page);
  }

  onPagerPageChange(page: number): void {
    this.pagerPage = page;
    console.log('Pager pagina corrente:', page);
  }

  onLoadMore(): void {
    this.isLoading = true;
    
    // Simula caricamento dati
    setTimeout(() => {
      this.loadedItems += 10;
      this.isLoading = false;
    }, 1000);
  }
}