// src/app/components/shared/pagination/load-more.component.ts

import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';

/**
 * Load More Component
 * 
 * Pulsante "Load More" per caricamento incrementale.
 * 
 * @example
 * <app-load-more
 *   [totalItems]="100"
 *   [loadedItems]="20"
 *   [loading]="isLoading"
 *   [showStatus]="true"
 *   (loadMore)="onLoadMore()">
 * </app-load-more>
 */
@Component({
  selector: 'app-load-more',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  template: `
    <div class="load-more">
      <div class="text-center text-muted mb-3" *ngIf="showStatus">
        Showing {{ loadedItems }} of {{ totalItems }} items
      </div>
      
      <button 
        class="load-more__button"
        [class.loading]="loading"
        [disabled]="isAllLoaded || loading"
        (click)="onLoadMoreClick()">
        <span class="loader"></span>
        <span class="text">{{ getButtonText() }}</span>
        <i-feather name="chevron-down" class="icon" *ngIf="!loading && !isAllLoaded"></i-feather>
      </button>
    </div>
  `,
  styleUrls: ['./load-more.component.scss']
})
export class LoadMoreComponent {
  @Input() totalItems: number = 0;
  @Input() loadedItems: number = 0;
  @Input() loading: boolean = false;
  @Input() showStatus: boolean = true;
  @Input() loadMoreText: string = 'Load More';
  @Input() loadingText: string = 'Loading...';
  @Input() allLoadedText: string = 'All Items Loaded';
  
  @Output() loadMore = new EventEmitter<void>();

  get isAllLoaded(): boolean {
    return this.loadedItems >= this.totalItems;
  }

  getButtonText(): string {
    if (this.loading) return this.loadingText;
    if (this.isAllLoaded) return this.allLoadedText;
    return this.loadMoreText;
  }

  onLoadMoreClick(): void {
    if (!this.loading && !this.isAllLoaded) {
      this.loadMore.emit();
    }
  }
}