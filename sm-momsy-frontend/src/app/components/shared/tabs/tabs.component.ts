// ================================================================================================
// FILE: src/app/components/shared/tabs/tabs.component.ts
// ================================================================================================

import { Component, Input, Output, EventEmitter, OnInit, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';
import { trigger, state, style, transition, animate } from '@angular/animations';

export interface TabItem {
  id: string;
  label: string;
  icon?: string;
  disabled?: boolean;
  badge?: string;
  badgeType?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';
  content?: any; // Può essere string o TemplateRef
}

/**
 * TabsComponent - Per tabs definiti via dati (data-driven)
 * 
 * @example
 * <app-tabs 
 *   [tabs]="tabItems" 
 *   [activeTabId]="currentTab"
 *   variant="pills"
 *   (tabChange)="handleTabChange($event)">
 * </app-tabs>
 */
@Component({
  selector: 'app-tabs',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="tabs" [class]="getTabsClasses()">
      <!-- Navigation Tabs -->
      <ul class="tabs__nav" role="tablist">
        <li 
          *ngFor="let tab of tabs; trackBy: trackByTabId"
          class="tabs__item"
          [class.active]="tab.id === activeTabId">
          
          <button
            type="button"
            class="tabs__link"
            [class.active]="tab.id === activeTabId"
            [class.disabled]="tab.disabled"
            [disabled]="tab.disabled"
            (click)="selectTab(tab.id)"
            [attr.aria-selected]="tab.id === activeTabId"
            [attr.aria-controls]="'tab-panel-' + tab.id"
            role="tab">
            
            <!-- Icon -->
            <i-feather 
              [name]="tab.icon" 
              *ngIf="tab.icon"
              class="icon">
            </i-feather>
            
            <!-- Label -->
            <span class="tabs__label">{{ tab.label }}</span>
            
            <!-- Badge -->
            <span 
              class="badge badge--sm" 
              [class]="'badge--' + (tab.badgeType || 'secondary')"
              *ngIf="tab.badge">
              {{ tab.badge }}
            </span>
          </button>
        </li>
      </ul>

      <!-- Tab Content -->
      <div class="tabs__content">
        <div 
          *ngFor="let tab of tabs; trackBy: trackByTabId"
          class="tabs__pane"
          [class.active]="tab.id === activeTabId"
          [@tabAnimation]="tab.id === activeTabId ? 'active' : 'inactive'"
          [attr.id]="'tab-panel-' + tab.id"
          [attr.aria-labelledby]="tab.id"
          role="tabpanel">
          
          <!-- Content rendering based on type -->
          <ng-container *ngIf="tab.id === activeTabId">
            <div *ngIf="isString(tab.content)" [innerHTML]="tab.content"></div>
            <ng-container *ngIf="isTemplateRef(tab.content)">
              <ng-container *ngTemplateOutlet="tab.content"></ng-container>
            </ng-container>
          </ng-container>
        </div>
      </div>
    </div>
  `,
  animations: [
    trigger('tabAnimation', [
      state('inactive', style({ 
        opacity: 0,
        transform: 'translateX(10px)',
        display: 'none'
      })),
      state('active', style({ 
        opacity: 1,
        transform: 'translateX(0)',
        display: 'block'
      })),
      transition('inactive => active', [
        style({ display: 'block', opacity: 0, transform: 'translateX(10px)' }),
        animate('200ms ease-out')
      ]),
      transition('active => inactive', [
        animate('150ms ease-in', style({ opacity: 0, transform: 'translateX(-10px)' })),
        style({ display: 'none' })
      ])
    ])
  ]
})
export class TabsComponent implements OnInit {
  @Input() tabs: TabItem[] = [];
  @Input() activeTabId?: string;
  @Input() variant: 'default' | 'pills' | 'line' | 'boxed' | 'separated' = 'default';
  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() justified: boolean = false;
  @Input() centered: boolean = false;
  @Input() vertical: boolean = false;
  @Input() customClass?: string;

  @Output() tabChange = new EventEmitter<string>();
  @Output() tabClick = new EventEmitter<TabItem>();

  ngOnInit() {
    // Imposta il primo tab come attivo se non specificato
    if (!this.activeTabId && this.tabs.length > 0) {
      const firstEnabledTab = this.tabs.find(t => !t.disabled);
      if (firstEnabledTab) {
        this.activeTabId = firstEnabledTab.id;
      }
    }
  }

  selectTab(tabId: string) {
    const tab = this.tabs.find(t => t.id === tabId);
    if (!tab || tab.disabled) return;

    this.activeTabId = tabId;
    this.tabChange.emit(tabId);
    this.tabClick.emit(tab);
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

  trackByTabId(index: number, tab: TabItem): string {
    return tab.id;
  }

  isString(value: any): boolean {
    return typeof value === 'string';
  }

  isTemplateRef(value: any): boolean {
    return value && typeof value.createEmbeddedView === 'function';
  }
}

// ================================================================================================
// ESEMPI DI UTILIZZO
// ================================================================================================

/*

╔══════════════════════════════════════════════════════════════════════════════════
║ ESEMPIO 1: Tabs Data-Driven (Approccio Semplice)
╚══════════════════════════════════════════════════════════════════════════════════

// Nel template:
<app-tabs 
  [tabs]="userTabs" 
  [activeTabId]="currentTab"
  variant="line"
  (tabChange)="onTabChange($event)">
</app-tabs>

// Nel component TypeScript:
import { Component } from '@angular/core';
import { TabItem } from './components/shared/tabs';

@Component({...})
export class UserDetailComponent {
  currentTab = 'profile';
  
  userTabs: TabItem[] = [
    { 
      id: 'profile', 
      label: 'Profilo', 
      icon: 'user',
      content: '<h3>Informazioni Profilo</h3><p>Dettagli utente...</p>'
    },
    { 
      id: 'permissions', 
      label: 'Permessi', 
      icon: 'shield',
      badge: '5',
      badgeType: 'warning',
      content: '<h3>Gestione Permessi</h3><p>Ruoli e accessi...</p>'
    },
    { 
      id: 'security', 
      label: 'Sicurezza', 
      icon: 'lock',
      content: '<h3>Impostazioni Sicurezza</h3><p>MFA, password...</p>'
    },
    { 
      id: 'activity', 
      label: 'Attività', 
      icon: 'activity',
      content: '<h3>Log Attività</h3><p>Cronologia azioni...</p>'
    }
  ];
  
  onTabChange(tabId: string) {
    console.log('Tab selezionato:', tabId);
    this.currentTab = tabId;
  }
}


╔══════════════════════════════════════════════════════════════════════════════════
║ ESEMPIO 2: Tabs con Template (Approccio Avanzato con Componenti)
╚══════════════════════════════════════════════════════════════════════════════════

<app-tab-group 
  variant="pills" 
  size="lg"
  [justified]="true"
  (tabChange)="handleTabChange($event)">
  
  <app-tab-pane 
    id="dashboard" 
    label="Dashboard" 
    icon="bar-chart" 
    [active]="true">
    <div class="card card--shadow">
      <div class="card__header">
        <h3 class="card__header__title">Dashboard Overview</h3>
      </div>
      <div class="card__body">
        <app-dashboard-stats></app-dashboard-stats>
      </div>
    </div>
  </app-tab-pane>
  
  <app-tab-pane 
    id="analytics" 
    label="Analytics" 
    icon="trending-up" 
    badge="5"
    badgeType="info">
    <div class="card card--shadow">
      <div class="card__body">
        <app-analytics-chart></app-analytics-chart>
      </div>
    </div>
  </app-tab-pane>
  
  <app-tab-pane 
    id="reports" 
    label="Report" 
    icon="file-text"
    [disabled]="!hasReportAccess">
    <div class="card card--shadow">
      <div class="card__body">
        <app-reports-list></app-reports-list>
      </div>
    </div>
  </app-tab-pane>
</app-tab-group>


╔══════════════════════════════════════════════════════════════════════════════════
║ ESEMPIO 3: Tabs Verticali in Layout Sidebar
╚══════════════════════════════════════════════════════════════════════════════════

<div class="row">
  <div class="col-12">
    <app-tab-group 
      variant="line" 
      [vertical]="true"
      (tabChange)="onSettingsTabChange($event)">
      
      <app-tab-pane 
        id="general" 
        label="Generale" 
        icon="settings" 
        [active]="true">
        <div class="settings-section">
          <h4>Impostazioni Generali</h4>
          <form>
            <div class="form-group">
              <label>Nome Applicazione</label>
              <input type="text" class="form-control" />
            </div>
          </form>
        </div>
      </app-tab-pane>
      
      <app-tab-pane 
        id="security" 
        label="Sicurezza" 
        icon="shield">
        <div class="settings-section">
          <h4>Sicurezza</h4>
          <div class="alert alert--info">
            <div class="alert__content">
              Configura le opzioni di sicurezza avanzate
            </div>
          </div>
        </div>
      </app-tab-pane>
      
      <app-tab-pane 
        id="notifications" 
        label="Notifiche" 
        icon="bell" 
        badge="3" 
        badgeType="warning">
        <div class="settings-section">
          <h4>Notifiche</h4>
          <div class="switch">
            <label>
              <input type="checkbox" checked />
              <span class="switch__slider"></span>
              Email notifications
            </label>
          </div>
        </div>
      </app-tab-pane>
    </app-tab-group>
  </div>
</div>


╔══════════════════════════════════════════════════════════════════════════════════
║ ESEMPIO 4: Tabs in Card con Variante Boxed
╚══════════════════════════════════════════════════════════════════════════════════

<div class="card card--shadow">
  <div class="card__header" style="padding: 0; border-bottom: 0;">
    <app-tab-group variant="boxed" [centered]="true">
      <app-tab-pane id="overview" label="Panoramica" [active]="true">
        <div style="padding: 1.5rem;">
          <h4>Panoramica Progetto</h4>
          <p>Statistiche e metriche principali del progetto in corso.</p>
          <div class="row mt-4">
            <div class="col-md-4">
              <div class="stat-card">
                <div class="stat-card__value">156</div>
                <div class="stat-card__label">Tasks Completati</div>
              </div>
            </div>
          </div>
        </div>
      </app-tab-pane>
      
      <app-tab-pane id="details" label="Dettagli">
        <div style="padding: 1.5rem;">
          <h4>Dettagli Tecnici</h4>
          <table class="table">
            <thead>
              <tr>
                <th>Componente</th>
                <th>Versione</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Frontend</td>
                <td>v2.1.0</td>
                <td><span class="badge badge--success">Attivo</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </app-tab-pane>
      
      <app-tab-pane id="history" label="Storico">
        <div style="padding: 1.5rem;">
          <h4>Cronologia Modifiche</h4>
          <div class="timeline">
            <div class="timeline-item">
              <div class="timeline-item__time">15/04/2025 09:30</div>
              <div class="timeline-item__title">Deployment v2.1</div>
            </div>
          </div>
        </div>
      </app-tab-pane>
    </app-tab-group>
  </div>
</div>


╔══════════════════════════════════════════════════════════════════════════════════
║ ESEMPIO 5: Tabs con Pills e Badge Dinamici
╚══════════════════════════════════════════════════════════════════════════════════

// Nel template:
<app-tabs 
  [tabs]="messageTabs" 
  variant="pills"
  size="sm"
  (tabChange)="loadMessages($event)">
</app-tabs>

// Nel component:
export class InboxComponent {
  messageTabs: TabItem[] = [
    { 
      id: 'all', 
      label: 'Tutti', 
      icon: 'inbox',
      badge: '24',
      badgeType: 'secondary'
    },
    { 
      id: 'unread', 
      label: 'Non letti', 
      icon: 'mail',
      badge: '8',
      badgeType: 'danger'
    },
    { 
      id: 'starred', 
      label: 'Speciali', 
      icon: 'star',
      badge: '3',
      badgeType: 'warning'
    },
    { 
      id: 'sent', 
      label: 'Inviati', 
      icon: 'send'
    }
  ];
  
  loadMessages(tabId: string) {
    // Carica i messaggi in base al tab selezionato
    console.log('Caricamento messaggi:', tabId);
  }
}


╔══════════════════════════════════════════════════════════════════════════════════
║ ESEMPIO 6: Tabs Responsive (Mobile/Desktop)
╚══════════════════════════════════════════════════════════════════════════════════

<div class="container">
  <app-tab-group 
    variant="line"
    [vertical]="isDesktop"
    [justified]="!isDesktop">
    
    <app-tab-pane id="home" label="Home" icon="home" [active]="true">
      <h3>Benvenuto</h3>
    </app-tab-pane>
    
    <app-tab-pane id="profile" label="Profilo" icon="user">
      <h3>Il Tuo Profilo</h3>
    </app-tab-pane>
    
    <app-tab-pane id="settings" label="Impostazioni" icon="settings">
      <h3>Configurazione</h3>
    </app-tab-pane>
  </app-tab-group>
</div>

// Nel component:
export class ResponsiveTabsComponent {
  isDesktop = window.innerWidth >= 992;
  
  @HostListener('window:resize')
  onResize() {
    this.isDesktop = window.innerWidth >= 992;
  }
}


╔══════════════════════════════════════════════════════════════════════════════════
║ ESEMPIO 7: Tabs con Lazy Loading dei Contenuti
╚══════════════════════════════════════════════════════════════════════════════════

<app-tab-group (tabChange)="onTabChange($event)">
  <app-tab-pane 
    id="tab1" 
    label="Dati Veloci" 
    [active]="true"
    [lazyLoad]="false">
    Contenuto sempre caricato
  </app-tab-pane>
  
  <app-tab-pane 
    id="tab2" 
    label="Dati Pesanti" 
    [lazyLoad]="true">
    <app-heavy-component *ngIf="activeTab === 'tab2'">
    </app-heavy-component>
  </app-tab-pane>
</app-tab-group>

*/