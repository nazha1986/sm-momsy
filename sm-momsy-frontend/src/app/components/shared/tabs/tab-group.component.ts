// ================================================================================================
// FILE: src/app/components/shared/tabs/tab-group.component.ts
// ================================================================================================

import { Component, Input, Output, EventEmitter, AfterContentInit, ContentChildren, QueryList, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';
import { TabPaneComponent } from './tab-pane.component';

/**
 * TabGroupComponent - Per tabs definiti via template
 * 
 * @example
 * <app-tab-group variant="line" size="lg">
 *   <app-tab-pane id="tab1" label="Tab 1" icon="home" [active]="true">
 *     Contenuto tab 1
 *   </app-tab-pane>
 *   <app-tab-pane id="tab2" label="Tab 2" icon="user">
 *     Contenuto tab 2
 *   </app-tab-pane>
 * </app-tab-group>
 */
@Component({
  selector: 'app-tab-group',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="tabs" [class]="getTabsClasses()">
      <!-- Navigation Tabs -->
      <div class="tabs__nav">
        <div 
          *ngFor="let pane of tabPanes; trackBy: trackByPaneId"
          class="tabs__item"
          [class.active]="pane.active">
          
          <a
            class="tabs__link"
            [class.active]="pane.active"
            [class.disabled]="pane.disabled"
            (click)="!pane.disabled && selectTab(pane.id)"
            [attr.data-tab]="pane.id"
            [style.cursor]="pane.disabled ? 'not-allowed' : 'pointer'">
            
            <!-- Icon (opzionale) -->
            <i-feather 
              [name]="pane.icon" 
              *ngIf="pane.icon"
              class="icon">
            </i-feather>
            
            <!-- Label -->
            <span *ngIf="!pane.icon || pane.icon === ''">{{ pane.label }}</span>
            <span *ngIf="pane.icon && pane.icon !== ''" class="tabs__label">{{ pane.label }}</span>
            
            <!-- Badge -->
            <span 
              class="badge badge--sm" 
              [class]="'badge--' + pane.badgeType"
              *ngIf="pane.badge">
              {{ pane.badge }}
            </span>
          </a>
        </div>
      </div>

      <!-- Tab Content -->
      <div class="tabs__content">
        <ng-content></ng-content>
      </div>
    </div>
  `
})
export class TabGroupComponent implements AfterContentInit {
  @Input() variant: 'default' | 'pills' | 'line' | 'boxed' | 'separated' = 'default';
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() justified: boolean = false;
  @Input() centered: boolean = false;
  @Input() vertical: boolean = false;
  @Input() customClass?: string;

  @Output() tabChange = new EventEmitter<string>();

  @ContentChildren(TabPaneComponent) tabPanes!: QueryList<TabPaneComponent>;

  ngAfterContentInit() {
    // Assicurati che almeno un tab sia attivo
    const hasActiveTab = this.tabPanes.some(pane => pane.active);
    if (!hasActiveTab && this.tabPanes.length > 0) {
      this.tabPanes.first.active = true;
    }
  }

  selectTab(tabId: string) {
    const pane = this.tabPanes.find(p => p.id === tabId);
    if (!pane || pane.disabled) return;

    this.tabPanes.forEach(p => {
      p.active = p.id === tabId;
    });

    this.tabChange.emit(tabId);
  }

  getTabsClasses(): string {
    const classes = [];

    if (this.variant !== 'default') {
      classes.push(`tabs--${this.variant}`);
    }

    if (this.size !== 'md') {
      classes.push(`tabs--${this.size}`);
    }

    if (this.justified) {
      classes.push('tabs--justified');
    }

    if (this.centered) {
      classes.push('tabs--center');
    }

    if (this.vertical) {
      classes.push('tabs--vertical');
    }

    if (this.customClass) {
      classes.push(this.customClass);
    }

    return classes.join(' ');
  }

  trackByPaneId(index: number, pane: TabPaneComponent): string {
    return pane.id;
  }
}