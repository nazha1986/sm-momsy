import { Component, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FeatherModule } from 'angular-feather';

// Shared Components for demo
import { AlertComponent } from '../shared/alert/alert.component';
import { TabsComponent } from '../shared/tabs/tabs.component';
import { TooltipComponent } from '../shared/tooltip/tooltip.component';
import { TooltipDirective } from '../../directives/tooltip.direcive';

// Services
import { AlertService } from '../../services/alert.service';
import { ToastService } from '../../services/toast.service';
import { AccordionComponent, AccordionItemComponent, BadgeComponent, SkeletonComponent, SpinnerComponent, StatusBadgeComponent, TagComponent } from '../shared';
import { BottomSheetComponent } from '../shared/modal/bottom-sheet.component';
import { PopoverComponent } from '../shared/popover/popover.component';
import { TabGroupComponent } from '../shared/tabs/tab-group.component';
import { TabPaneComponent } from '../shared/tabs/tab-pane.component';

@Component({
  selector: 'app-generic-example',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FeatherModule,
    AlertComponent,
    // TabsComponent,
    TabGroupComponent,
    TabPaneComponent,
    TooltipComponent,
    TooltipDirective,
    BadgeComponent,
    TagComponent,
    StatusBadgeComponent,
    AccordionComponent,
    AccordionItemComponent,
    SkeletonComponent,
    SpinnerComponent,
    BottomSheetComponent,
    PopoverComponent
  ],
  template: `
    <!-- src/app/components/examples/generic-example.component.html -->
<div class="container py-5">
  <h1 class="mb-5">Componenti Generici - Esempi</h1>
<!-- Alerts & Toasts Section -->
      <div class="row">
        <div class="col-md-6">
          <h5 class="mb-3">Alerts Examples</h5>
          <p class="text-muted mb-3">Trigger dynamic alerts using the <code>AlertService</code>. Alerts will appear in the top-right corner of the main layout.</p>
          <div class="btn-group flex-wrap" role="group" aria-label="Alert examples">
            <button class="btn btn--success btn--sm" (click)="showAlert('success')">Success Alert</button>
            <button class="btn btn--danger btn--sm" (click)="showAlert('error')">Error Alert</button>
            <button class="btn btn--warning btn--sm" (click)="showAlert('warning')">Warning Alert</button>
            <button class="btn btn--info btn--sm" (click)="showAlert('info')">Info Alert</button>
            <button class="btn btn--primary btn--sm" (click)="showAlert('bordered')">Bordered Info</button>
            <button class="btn btn--secondary btn--sm" (click)="showAlert('shadow')">Shadow Success</button>
          </div>
          <hr class="my-4">
          <h6 class="mb-3">Inline Static Alerts</h6>
          <app-alert type="success" title="Operazione completata!" [dismissible]="true">
            Questo è un alert statico inserito direttamente nel template.
          </app-alert>
          <app-alert type="warning" variant="border-left" [showIcon]="true">
            <strong>Attenzione!</strong> Questo alert ha una variante con bordo a sinistra.
          </app-alert>
        </div>
        <div class="col-md-6">
          <h5 class="mb-3">Toasts Examples</h5>
           <p class="text-muted mb-3">Trigger dynamic toasts using the <code>ToastService</code>. Toasts will appear in the bottom-right corner.</p>
          <div class="btn-group flex-wrap" role="group" aria-label="Toast examples">
            <button class="btn btn--success btn--sm" (click)="showToast('success')">Success Toast</button>
            <button class="btn btn--danger btn--sm" (click)="showToast('error')">Error Toast</button>
            <button class="btn btn--warning btn--sm" (click)="showToast('warning')">Warning Toast</button>
            <button class="btn btn--info btn--sm" (click)="showToast('info')">Info Toast</button>
             <button class="btn btn--primary btn--sm" (click)="showToast('action')">Toast with Action</button>
          </div>
        </div>
      </div>

      <hr class="my-4">

      <!-- Tabs & Tooltips Section -->
      <div class="row mt-4">
        <div class="col-md-6">
          <h5 class="mb-3">Tabs Examples</h5>
           <app-tab-group variant="line">
            <app-tab-pane id="tab1" label="Profilo" icon="user" [active]="true">
              <div class="p-3">
                <h6>Contenuto Profilo</h6>
                <p>Informazioni relative al profilo utente. Puoi inserire form, dati e molto altro qui.</p>
              </div>
            </app-tab-pane>
            <app-tab-pane id="tab2" label="Notifiche" icon="bell" badge="3" badgeType="danger">
              <div class="p-3">
                <h6>Contenuto Notifiche</h6>
                <p>Elenco delle notifiche recenti per l'utente.</p>
              </div>
            </app-tab-pane>
            <app-tab-pane id="tab3" label="Impostazioni" icon="settings">
               <div class="p-3">
                <h6>Contenuto Impostazioni</h6>
                <p>Opzioni e preferenze per personalizzare l'account.</p>
              </div>
            </app-tab-pane>
           </app-tab-group>

            <h6 class="mt-4 mb-3">Tabs Pills Style</h6>
            <app-tab-group variant="pills">
                <app-tab-pane id="pills1" label="Home" [active]="true">
                    <p class="p-3 m-0">Contenuto della home pill.</p>
                </app-tab-pane>
                <app-tab-pane id="pills2" label="Messaggi">
                     <p class="p-3 m-0">Contenuto dei messaggi.</p>
                </app-tab-pane>
            </app-tab-group>

        </div>
        <div class="col-md-6">
          <h5 class="mb-3">Tooltips Examples</h5>
          <p class="text-muted mb-3">Esempi di tooltip usando sia la direttiva che il componente wrapper.</p>
           <div class="d-flex gap-3 flex-wrap">
              <button class="btn btn--primary" appTooltip="Questo è un tooltip in alto (default)" tooltipPosition="top">
                Tooltip Top
              </button>
               <button class="btn btn--secondary" appTooltip="Tooltip a destra" tooltipPosition="right">
                Tooltip Right
              </button>
               <button class="btn btn--info" appTooltip="Tooltip in basso" tooltipPosition="bottom">
                Tooltip Bottom
              </button>
               <button class="btn btn--light" appTooltip="Tooltip a sinistra" tooltipPosition="left">
                Tooltip Left
              </button>
               <button class="btn btn--danger" appTooltip="Tooltip rosso!" tooltipTheme="danger">
                Tooltip Danger
              </button>
              <app-tooltip content="Questo è un tooltip su un'icona" position="top">
                <i-feather name="help-circle" class="text-muted cursor-pointer"></i-feather>
              </app-tooltip>
           </div>
           <h6 class="mt-4 mb-3">Tooltip with HTML Content (Wrapper Component)</h6>
           <app-tooltip position="bottom" theme="light" [interactive]="true">
                <button class="btn btn--secondary">Info Utente</button>
                <div slot="tooltip" class="text-start p-1">
                    <strong class="d-block mb-1">Mario Rossi</strong>
                    <p class="mb-0 font-size-sm">Amministratore del sistema. Clicca per vedere i dettagli.</p>
                </div>
            </app-tooltip>
        </div>
      </div>
  <!-- ============================================ -->
  <!-- 1. BADGE EXAMPLES -->
  <!-- ============================================ -->
  <!-- ============================================ -->
<!-- 1. BADGE EXAMPLES - CORRECTED -->
<!-- ============================================ -->
<section class="mb-5">
  <div class="card">
    <div class="card__header">
      <h2 class="card__header__title">1. Badge Component</h2>
    </div>
    <div class="card__body">
      
      <!-- Basic Badges -->
      <h3 class="h5 mb-3">Basic Badges (Solid)</h3>
      <div class="d-flex flex-wrap gap-2 mb-4">
        <app-badge variant="primary" badgeStyle="solid">Primary</app-badge>
        <app-badge variant="secondary" badgeStyle="solid">Secondary</app-badge>
        <app-badge variant="success" badgeStyle="solid">Success</app-badge>
        <app-badge variant="danger" badgeStyle="solid">Danger</app-badge>
        <app-badge variant="warning" badgeStyle="solid">Warning</app-badge>
        <app-badge variant="info" badgeStyle="solid">Info</app-badge>
        <app-badge variant="dark" badgeStyle="solid">Dark</app-badge>
        <app-badge variant="light" badgeStyle="solid">Light</app-badge>
      </div>

      <!-- Outline Badges -->
      <h3 class="h5 mb-3">Outline Badges</h3>
      <div class="d-flex flex-wrap gap-2 mb-4">
        <app-badge variant="primary" badgeStyle="outline">Primary</app-badge>
        <app-badge variant="success" badgeStyle="outline">Success</app-badge>
        <app-badge variant="danger" badgeStyle="outline">Danger</app-badge>
        <app-badge variant="warning" badgeStyle="outline">Warning</app-badge>
      </div>

      <!-- Light Badges -->
      <h3 class="h5 mb-3">Light Badges</h3>
      <div class="d-flex flex-wrap gap-2 mb-4">
        <app-badge variant="primary" badgeStyle="light">Primary</app-badge>
        <app-badge variant="success" badgeStyle="light">Success</app-badge>
        <app-badge variant="danger" badgeStyle="light">Danger</app-badge>
        <app-badge variant="info" badgeStyle="light">Info</app-badge>
      </div>

      <!-- Sizes -->
      <h3 class="h5 mb-3">Badge Sizes</h3>
      <div class="d-flex flex-wrap align-items-center gap-2 mb-4">
        <app-badge variant="primary" size="xs">Extra Small</app-badge>
        <app-badge variant="primary" size="sm">Small</app-badge>
        <app-badge variant="primary">Normal</app-badge>
        <app-badge variant="primary" size="lg">Large</app-badge>
      </div>

      <!-- Pill Badges -->
      <h3 class="h5 mb-3">Pill Badges</h3>
      <div class="d-flex flex-wrap gap-2 mb-4">
        <app-badge variant="primary" [pill]="true">Pill Badge</app-badge>
        <app-badge variant="success" [pill]="true">12</app-badge>
        <app-badge variant="danger" [pill]="true">99+</app-badge>
        <app-badge variant="info" [pill]="true" icon="bell">Notifications</app-badge>
      </div>

      <!-- Badges with Icons -->
      <h3 class="h5 mb-3">Badges with Icons</h3>
      <div class="d-flex flex-wrap gap-2 mb-4">
        <app-badge variant="success" icon="check">Verified</app-badge>
        <app-badge variant="danger" icon="x">Error</app-badge>
        <app-badge variant="warning" icon="alert-triangle">Warning</app-badge>
        <app-badge variant="info" icon="info">Info</app-badge>
        <app-badge variant="primary" icon="star" iconPosition="right">Featured</app-badge>
      </div>

      <!-- Dot Badges -->
      <h3 class="h5 mb-3">Dot Badges</h3>
      <div class="d-flex flex-wrap gap-2 mb-4">
        <app-badge variant="success" [dot]="true">Online</app-badge>
        <app-badge variant="danger" [dot]="true">Offline</app-badge>
        <app-badge variant="warning" [dot]="true">Away</app-badge>
        <app-badge variant="primary" [dot]="true">Disponibile</app-badge>
      </div>

      <!-- Badges con Tooltip -->
      <h3 class="h5 mb-3">Badges with Tooltip</h3>
      <div class="d-flex flex-wrap gap-2 mb-4">
        <app-badge 
          variant="primary" 
          tooltip="Questo è un tooltip"
          tooltipPosition="top">
          Hover per tooltip
        </app-badge>
        <app-badge 
          variant="success" 
          icon="check"
          tooltip="Ordine completato con successo"
          tooltipPosition="bottom">
          Completato
        </app-badge>
      </div>

      <!-- Use Cases -->
      <h3 class="h5 mb-3">Use Cases</h3>
      <div class="mb-3">
        <h4 class="h6 mb-2">Product Tags</h4>
        <div class="d-flex flex-wrap gap-2">
          <app-badge variant="success" badgeStyle="light" [pill]="true">Nuovo</app-badge>
          <app-badge variant="danger" badgeStyle="light" [pill]="true">Saldo</app-badge>
          <app-badge variant="warning" badgeStyle="light" [pill]="true">Limitato</app-badge>
          <app-badge variant="info" badgeStyle="light" [pill]="true">Esclusivo</app-badge>
        </div>
      </div>

      <div class="mb-3">
        <h4 class="h6 mb-2">User Profile</h4>
        <div class="d-flex align-items-center gap-3">
          <div class="position-relative">
            <img src="https://i.pravatar.cc/60" alt="User" class="rounded-circle" style="width: 60px; height: 60px;">
            <app-badge 
              variant="success" 
              size="xs" 
              [pill]="true"
              style="outline">
            </app-badge>
          </div>
          <div>
            <h5 class="mb-1">Mario Rossi <app-badge variant="primary" size="xs" icon="check">Verified</app-badge></h5>
            <p class="mb-0 text-muted">
              <app-badge variant="secondary" badgeStyle="light" size="sm">Admin</app-badge>
              <app-badge variant="info" badgeStyle="light" size="sm">Developer</app-badge>
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
<!-- ============================================ -->
<!-- 1.5 TAG EXAMPLES (NEW!) -->
<!-- ============================================ -->
<section class="mb-5">
  <div class="card">
    <div class="card__header">
      <h2 class="card__header__title">1.5 Tag Component</h2>
    </div>
    <div class="card__body">
      
      <!-- Basic Tags -->
      <h3 class="h5 mb-3">Basic Tags</h3>
      <div class="tag-container mb-4">
        <app-tag variant="primary">Angular</app-tag>
        <app-tag variant="secondary">TypeScript</app-tag>
        <app-tag variant="success">Approved</app-tag>
        <app-tag variant="danger">Deprecated</app-tag>
        <app-tag variant="warning">Beta</app-tag>
        <app-tag variant="info">New</app-tag>
      </div>

      <!-- Tags with Icons -->
      <h3 class="h5 mb-3">Tags with Icons</h3>
      <div class="tag-container mb-4">
        <app-tag variant="primary" icon="code">Frontend</app-tag>
        <app-tag variant="success" icon="database">Backend</app-tag>
        <app-tag variant="info" icon="smartphone">Mobile</app-tag>
        <app-tag variant="warning" icon="cloud">Cloud</app-tag>
      </div>

      <!-- Removable Tags -->
      <h3 class="h5 mb-3">Removable Tags</h3>
      <div class="tag-container mb-4">
        <app-tag variant="primary" [removable]="true" (remove)="onTagRemove('React')">React</app-tag>
        <app-tag variant="success" [removable]="true" (remove)="onTagRemove('Vue')">Vue</app-tag>
        <app-tag variant="info" [removable]="true" (remove)="onTagRemove('Angular')">Angular</app-tag>
        <app-tag variant="warning" [removable]="true" (remove)="onTagRemove('Svelte')">Svelte</app-tag>
      </div>

      <!-- Rounded Tags -->
      <h3 class="h5 mb-3">Rounded Tags</h3>
      <div class="tag-container mb-4">
        <app-tag variant="primary" [rounded]="true">Design</app-tag>
        <app-tag variant="success" [rounded]="true">Development</app-tag>
        <app-tag variant="info" [rounded]="true">Marketing</app-tag>
        <app-tag variant="danger" [rounded]="true">Sales</app-tag>
      </div>

      <!-- Bordered Tags -->
      <h3 class="h5 mb-3">Bordered Tags</h3>
      <div class="tag-container mb-4">
        <app-tag variant="primary" [bordered]="true">UI/UX</app-tag>
        <app-tag variant="success" [bordered]="true">Full Stack</app-tag>
        <app-tag variant="warning" [bordered]="true">DevOps</app-tag>
        <app-tag variant="info" [bordered]="true">QA</app-tag>
      </div>

      <!-- Tag Sizes -->
      <h3 class="h5 mb-3">Tag Sizes</h3>
      <div class="tag-container align-items-center mb-4">
        <app-tag variant="primary" size="sm">Small</app-tag>
        <app-tag variant="primary">Normal</app-tag>
        <app-tag variant="primary" size="lg">Large</app-tag>
      </div>

      <!-- Link Tags -->
      <h3 class="h5 mb-3">Clickable Tags</h3>
      <div class="tag-container mb-4">
        <app-tag variant="primary" [link]="true">JavaScript</app-tag>
        <app-tag variant="success" [link]="true">Python</app-tag>
        <app-tag variant="info" [link]="true">Java</app-tag>
        <app-tag variant="warning" [link]="true">Go</app-tag>
      </div>

      <hr class="my-5">

      <!-- Use Case: Skills -->
      <h3 class="h5 mb-3">Use Case: User Skills</h3>
      <div class="card">
        <div class="card__body">
          <div class="d-flex align-items-start gap-3 mb-3">
            <img src="https://i.pravatar.cc/80" alt="User" class="rounded-circle" style="width: 80px; height: 80px;">
            <div class="flex-grow-1">
              <h4 class="mb-1">Luca Bianchi</h4>
              <p class="text-muted mb-3">Full Stack Developer</p>
              <div class="mb-3">
                <div class="text-muted mb-2"><small>Skills</small></div>
                <div class="tag-container">
                  <app-tag variant="primary" icon="code" [removable]="true">Angular</app-tag>
                  <app-tag variant="primary" icon="code" [removable]="true">React</app-tag>
                  <app-tag variant="success" icon="database" [removable]="true">Node.js</app-tag>
                  <app-tag variant="success" icon="database" [removable]="true">MongoDB</app-tag>
                  <app-tag variant="info" icon="layout" [removable]="true">SCSS</app-tag>
                  <app-tag variant="warning" icon="tool" [removable]="true">Docker</app-tag>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <hr class="my-5">

      <!-- Use Case: Product Categories -->
      <h3 class="h5 mb-3">Use Case: Product Categories</h3>
      <div class="card">
        <div class="card__body">
          <h4 class="mb-3">Laptop Professional 15"</h4>
          <div class="tag-container mb-3">
            <app-tag variant="primary" [rounded]="true">Elettronica</app-tag>
            <app-tag variant="info" [rounded]="true">Computer</app-tag>
            <app-tag variant="success" [rounded]="true">In Stock</app-tag>
            <app-tag variant="warning" icon="zap" [rounded]="true">Offerta</app-tag>
          </div>
          <p class="text-muted mb-2">Processore Intel i7, 16GB RAM, SSD 512GB</p>
          <p class="h4 text-primary">€ 1.299,00</p>
        </div>
      </div>

      <hr class="my-5">

      <!-- Use Case: Filter Tags -->
      <h3 class="h5 mb-3">Use Case: Active Filters</h3>
      <div class="card">
        <div class="card__body">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h5 class="mb-0">Filtri attivi (5)</h5>
            <button class="btn btn--sm btn--outline btn--danger">Rimuovi tutti</button>
          </div>
          <div class="tag-container">
            <app-tag variant="primary" [removable]="true" [bordered]="true">Categoria: Elettronica</app-tag>
            <app-tag variant="success" [removable]="true" [bordered]="true">Prezzo: €500-€1500</app-tag>
            <app-tag variant="info" [removable]="true" [bordered]="true">Brand: Apple</app-tag>
            <app-tag variant="warning" [removable]="true" [bordered]="true">Disponibilità: In Stock</app-tag>
            <app-tag variant="secondary" [removable]="true" [bordered]="true">Rating: 4+ stelle</app-tag>
          </div>
        </div>
      </div>

      <hr class="my-5">

      <!-- Use Case: Blog Post Tags -->
      <h3 class="h5 mb-3">Use Case: Blog Post Tags</h3>
      <div class="card">
        <div class="card__body">
          <h4 class="mb-2">Come costruire una PWA con Angular</h4>
          <p class="text-muted mb-3">Pubblicato il 15 Gennaio 2024 da Mario Rossi</p>
          <div class="tag-container mb-3">
            <app-tag variant="primary" [link]="true" [rounded]="true">#angular</app-tag>
            <app-tag variant="info" [link]="true" [rounded]="true">#pwa</app-tag>
            <app-tag variant="success" [link]="true" [rounded]="true">#typescript</app-tag>
            <app-tag variant="secondary" [link]="true" [rounded]="true">#tutorial</app-tag>
          </div>
          <p>
            In questo articolo vedremo come costruire una Progressive Web App utilizzando Angular...
          </p>
        </div>
      </div>

    </div>
  </div>
</section>
  <!-- ============================================ -->
  <!-- 2. STATUS BADGE EXAMPLES -->
  <!-- ============================================ -->
  <section class="mb-5">
    <div class="card">
      <div class="card__header">
        <h2 class="card__header__title">2. Status Badge Component</h2>
      </div>
      <div class="card__body">
        
        <!-- Basic Status Badges -->
        <h3 class="h5 mb-3">Basic Status Badges</h3>
        <div class="d-flex flex-wrap gap-3 mb-4">
          <app-status-badge status="active">Attivo</app-status-badge>
          <app-status-badge status="inactive">Inattivo</app-status-badge>
          <app-status-badge status="pending">In Attesa</app-status-badge>
          <app-status-badge status="completed">Completato</app-status-badge>
          <app-status-badge status="error">Errore</app-status-badge>
          <app-status-badge status="warning">Attenzione</app-status-badge>
          <app-status-badge status="draft">Bozza</app-status-badge>
        </div>

        <!-- Sizes -->
        <h3 class="h5 mb-3">Status Badge Sizes</h3>
        <div class="d-flex flex-wrap align-items-center gap-3 mb-4">
          <app-status-badge status="active" size="sm">Small Active</app-status-badge>
          <app-status-badge status="active">Normal Active</app-status-badge>
          <app-status-badge status="active" size="lg">Large Active</app-status-badge>
        </div>

        <!-- Online/Offline Status -->
        <h3 class="h5 mb-3">Connection Status</h3>
        <div class="d-flex flex-wrap gap-3 mb-4">
          <app-status-badge status="online">Online</app-status-badge>
          <app-status-badge status="offline">Offline</app-status-badge>
          <app-status-badge status="pending">Connecting...</app-status-badge>
        </div>

        <!-- Use Cases -->
        <h3 class="h5 mb-3">Use Cases - Order Status</h3>
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Ordine</th>
                <th>Cliente</th>
                <th>Totale</th>
                <th>Stato</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>#ORD-001</td>
                <td>Mario Rossi</td>
                <td>€ 150,00</td>
                <td><app-status-badge status="completed">Completato</app-status-badge></td>
              </tr>
              <tr>
                <td>#ORD-002</td>
                <td>Giulia Verdi</td>
                <td>€ 320,00</td>
                <td><app-status-badge status="pending">In Lavorazione</app-status-badge></td>
              </tr>
              <tr>
                <td>#ORD-003</td>
                <td>Luca Bianchi</td>
                <td>€ 89,00</td>
                <td><app-status-badge status="active">Spedito</app-status-badge></td>
              </tr>
              <tr>
                <td>#ORD-004</td>
                <td>Anna Neri</td>
                <td>€ 210,00</td>
                <td><app-status-badge status="error">Annullato</app-status-badge></td>
              </tr>
              <tr>
                <td>#ORD-005</td>
                <td>Paolo Rossi</td>
                <td>€ 450,00</td>
                <td><app-status-badge status="draft">Bozza</app-status-badge></td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Server Status Dashboard -->
        <h3 class="h5 mb-3">Server Status Dashboard</h3>
        <div class="row">
          <div class="col-md-3 mb-3">
            <div class="card">
              <div class="card__body card__body--sm">
                <div class="d-flex justify-content-between align-items-center">
                  <span class="text-muted">Web Server</span>
                  <app-status-badge status="active" size="sm">Running</app-status-badge>
                </div>
              </div>
            </div>
          </div>
          <div class="col-md-3 mb-3">
            <div class="card">
              <div class="card__body card__body--sm">
                <div class="d-flex justify-content-between align-items-center">
                  <span class="text-muted">Database</span>
                  <app-status-badge status="active" size="sm">Running</app-status-badge>
                </div>
              </div>
            </div>
          </div>
          <div class="col-md-3 mb-3">
            <div class="card">
              <div class="card__body card__body--sm">
                <div class="d-flex justify-content-between align-items-center">
                  <span class="text-muted">API Gateway</span>
                  <app-status-badge status="warning" size="sm">High Load</app-status-badge>
                </div>
              </div>
            </div>
          </div>
          <div class="col-md-3 mb-3">
            <div class="card">
              <div class="card__body card__body--sm">
                <div class="d-flex justify-content-between align-items-center">
                  <span class="text-muted">Backup Service</span>
                  <app-status-badge status="error" size="sm">Stopped</app-status-badge>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ============================================ -->
  <!-- 3. ACCORDION EXAMPLES -->
  <!-- ============================================ -->
  <section class="mb-5">
    <div class="card">
      <div class="card__header">
        <h2 class="card__header__title">3. Accordion Component</h2>
      </div>
      <div class="card__body">
        
        <!-- Basic Accordion -->
        <h3 class="h5 mb-3">Basic Accordion (Single Open)</h3>
        <app-accordion [chevron]="true">
          <app-accordion-item title="Cos'è SM Momsy?">
            SM Momsy è un'azienda leader nel settore del trading e della logistica internazionale. 
            Offriamo soluzioni complete per l'importazione ed esportazione di merci in tutto il mondo.
          </app-accordion-item>
          <app-accordion-item title="Quali servizi offrite?">
            Offriamo una vasta gamma di servizi tra cui:
            <ul class="mt-2 mb-0">
              <li>Gestione ordini e spedizioni</li>
              <li>Consulenza doganale</li>
              <li>Logistica integrata</li>
              <li>Tracking real-time delle spedizioni</li>
            </ul>
          </app-accordion-item>
          <app-accordion-item title="Come posso tracciare il mio ordine?">
            Puoi tracciare il tuo ordine accedendo alla sezione "I miei ordini" nel dashboard. 
            Ogni ordine ha un codice di tracking univoco che ti permette di seguire la spedizione in tempo reale.
          </app-accordion-item>
          <app-accordion-item title="Quali sono i tempi di consegna?">
            I tempi di consegna variano in base alla destinazione e al tipo di spedizione scelto. 
            In media, le spedizioni nazionali richiedono 2-3 giorni lavorativi, mentre quelle internazionali 5-10 giorni lavorativi.
          </app-accordion-item>
        </app-accordion>

        <hr class="my-5">

        <!-- Multiple Open Accordion -->
        <h3 class="h5 mb-3">Multiple Open Accordion</h3>
        <app-accordion [allowMultiple]="true" [chevron]="true">
          <app-accordion-item title="Sezione 1" [isOpen]="true">
            Questo accordion permette di aprire più sezioni contemporaneamente.
          </app-accordion-item>
          <app-accordion-item title="Sezione 2" [isOpen]="true">
            Puoi espandere questa sezione senza chiudere le altre.
          </app-accordion-item>
          <app-accordion-item title="Sezione 3">
            Questa funzionalità è utile quando l'utente deve consultare più informazioni contemporaneamente.
          </app-accordion-item>
        </app-accordion>

        <hr class="my-5">

        <!-- Borderless Accordion -->
        <h3 class="h5 mb-3">Borderless Accordion</h3>
        <app-accordion variant="borderless" [chevron]="true">
          <app-accordion-item title="Informazioni di base">
            Design minimalista con separatori sottili tra le sezioni.
          </app-accordion-item>
          <app-accordion-item title="Dettagli tecnici">
            Perfetto per FAQ e documentazione dove si preferisce un layout pulito.
          </app-accordion-item>
          <app-accordion-item title="Supporto">
            Ideale per sezioni di supporto e help center.
          </app-accordion-item>
        </app-accordion>

        <hr class="my-5">

        <!-- Small Size Accordion -->
        <h3 class="h5 mb-3">Small Size Accordion</h3>
        <app-accordion size="sm" [chevron]="true">
          <app-accordion-item title="Opzione compatta 1">
            Accordion con dimensioni ridotte, ideale per sidebar o spazi limitati.
          </app-accordion-item>
          <app-accordion-item title="Opzione compatta 2">
            Font size e padding ridotti per massimizzare lo spazio disponibile.
          </app-accordion-item>
          <app-accordion-item title="Opzione compatta 3">
            Mantiene la stessa funzionalità in un formato più compatto.
          </app-accordion-item>
        </app-accordion>

        <hr class="my-5">

        <!-- Use Case: Product Specifications -->
        <h3 class="h5 mb-3">Use Case: Product Specifications</h3>
        <div class="row">
          <div class="col-md-4 mb-3">
            <img src="https://via.placeholder.com/400x300" alt="Product" class="w-100 rounded">
          </div>
          <div class="col-md-8">
            <h4>Laptop Professional 15"</h4>
            <p class="text-muted mb-3">Processore Intel i7, 16GB RAM, SSD 512GB</p>
            <p class="h4 text-primary mb-4">€ 1.299,00</p>
            
            <app-accordion variant="borderless" [chevron]="true">
              <app-accordion-item title="Specifiche tecniche">
                <table class="table table--sm">
                  <tbody>
                    <tr>
                      <td><strong>Processore</strong></td>
                      <td>Intel Core i7-12700H (12a gen)</td>
                    </tr>
                    <tr>
                      <td><strong>RAM</strong></td>
                      <td>16GB DDR4 3200MHz</td>
                    </tr>
                    <tr>
                      <td><strong>Storage</strong></td>
                      <td>512GB SSD NVMe</td>
                    </tr>
                    <tr>
                      <td><strong>Display</strong></td>
                      <td>15.6" Full HD IPS</td>
                    </tr>
                    <tr>
                      <td><strong>Scheda grafica</strong></td>
                      <td>NVIDIA GeForce RTX 3050</td>
                    </tr>
                  </tbody>
                </table>
              </app-accordion-item>
              <app-accordion-item title="Spedizione e consegna">
                <ul class="mb-0">
                  <li>Spedizione gratuita per ordini superiori a € 500</li>
                  <li>Consegna standard: 3-5 giorni lavorativi</li>
                  <li>Consegna express: 1-2 giorni lavorativi (+€ 15)</li>
                  <li>Ritiro in negozio disponibile</li>
                </ul>
              </app-accordion-item>
              <app-accordion-item title="Garanzia e resi">
                <p class="mb-2">Questo prodotto include:</p>
                <ul class="mb-2">
                  <li>Garanzia del produttore: 2 anni</li>
                  <li>Diritto di recesso: 14 giorni</li>
                  <li>Assistenza tecnica gratuita</li>
                </ul>
                <p class="mb-0 text-muted">
                  <small>Per maggiori informazioni consulta i nostri termini e condizioni.</small>
                </p>
              </app-accordion-item>
            </app-accordion>
			</div>
        </div>
      </div>
    </div>
  </section>

  <!-- ============================================ -->
  <!-- 4. SKELETON LOADER EXAMPLES -->
  <!-- ============================================ -->
  <section class="mb-5">
    <div class="card">
      <div class="card__header">
        <h2 class="card__header__title">4. Skeleton Loader Component</h2>
        <div class="card__header__actions">
          <button class="btn btn--sm btn--primary" (click)="toggleSkeletons()">
            {{ showSkeletons ? 'Nascondi Skeletons' : 'Mostra Skeletons' }}
          </button>
        </div>
      </div>
      <div class="card__body">
        
        <!-- Basic Skeleton Types -->
        <h3 class="h5 mb-3">Basic Skeleton Types</h3>
        <div class="row mb-4">
          <div class="col-md-6 mb-3">
            <h4 class="h6 mb-2">Text Skeletons</h4>
            <app-skeleton type="text"></app-skeleton>
            <app-skeleton type="text"></app-skeleton>
            <app-skeleton type="text" width="80%"></app-skeleton>
          </div>
          <div class="col-md-6 mb-3">
            <h4 class="h6 mb-2">Circle & Avatar</h4>
            <div class="d-flex gap-3 align-items-center">
              <app-skeleton type="circle"></app-skeleton>
              <app-skeleton type="avatar"></app-skeleton>
              <app-skeleton type="avatar" size="lg"></app-skeleton>
            </div>
          </div>
        </div>

        <div class="row mb-4">
          <div class="col-md-6 mb-3">
            <h4 class="h6 mb-2">Button Skeleton</h4>
            <app-skeleton type="button"></app-skeleton>
          </div>
          <div class="col-md-6 mb-3">
            <h4 class="h6 mb-2">Input Skeleton</h4>
            <app-skeleton type="input"></app-skeleton>
          </div>
        </div>

        <div class="row mb-4">
          <div class="col-md-6 mb-3">
            <h4 class="h6 mb-2">Image Skeleton</h4>
            <app-skeleton type="image"></app-skeleton>
          </div>
          <div class="col-md-6 mb-3">
            <h4 class="h6 mb-2">Card Skeleton</h4>
            <app-skeleton type="card"></app-skeleton>
          </div>
        </div>

        <hr class="my-5">

        <!-- Avatar Sizes -->
        <h3 class="h5 mb-3">Avatar Sizes</h3>
        <div class="d-flex gap-3 align-items-center mb-4">
          <app-skeleton type="avatar" size="sm"></app-skeleton>
          <app-skeleton type="avatar"></app-skeleton>
          <app-skeleton type="avatar" size="lg"></app-skeleton>
        </div>

        <hr class="my-5">

        <!-- Use Case: Loading User Profile -->
        <h3 class="h5 mb-3">Use Case: Loading User Profile</h3>
        <div class="card">
          <div class="card__body">
            <div *ngIf="!showSkeletons; else userSkeleton">
              <div class="d-flex align-items-start gap-3 mb-3">
                <img src="https://i.pravatar.cc/80" alt="User" class="rounded-circle" style="width: 80px; height: 80px;">
                <div class="flex-grow-1">
                  <h4 class="mb-1">Mario Rossi</h4>
                  <p class="text-muted mb-2">Senior Developer &#64; SM Momsy</p>
                  <div class="d-flex gap-2">
                    <app-badge variant="primary" size="sm">Admin</app-badge>
                    <app-badge variant="success" size="sm" icon="check">Verified</app-badge>
                  </div>
                </div>
              </div>
              <p class="mb-3">
                Sviluppatore full-stack con oltre 10 anni di esperienza nello sviluppo di applicazioni web moderne.
                Specializzato in Angular, React e Node.js.
              </p>
              <div class="row">
                <div class="col-4">
                  <div class="text-center">
                    <div class="h4 mb-0 text-primary">156</div>
                    <small class="text-muted">Progetti</small>
                  </div>
                </div>
                <div class="col-4">
                  <div class="text-center">
                    <div class="h4 mb-0 text-success">1.2K</div>
                    <small class="text-muted">Followers</small>
                  </div>
                </div>
                <div class="col-4">
                  <div class="text-center">
                    <div class="h4 mb-0 text-info">342</div>
                    <small class="text-muted">Following</small>
                  </div>
                </div>
              </div>
            </div>
            <ng-template #userSkeleton>
              <div class="d-flex align-items-start gap-3 mb-3">
                <app-skeleton type="avatar" size="lg"></app-skeleton>
                <div class="flex-grow-1">
                  <app-skeleton type="text" width="200px"></app-skeleton>
                  <app-skeleton type="text" width="300px"></app-skeleton>
                  <div class="d-flex gap-2 mt-2">
                    <app-skeleton type="button" width="60px" height="24px"></app-skeleton>
                    <app-skeleton type="button" width="80px" height="24px"></app-skeleton>
                  </div>
                </div>
              </div>
              <app-skeleton type="text"></app-skeleton>
              <app-skeleton type="text"></app-skeleton>
              <app-skeleton type="text" width="70%"></app-skeleton>
              <div class="row mt-3">
                <div class="col-4">
                  <app-skeleton type="text" width="60px" height="32px"></app-skeleton>
                  <app-skeleton type="text" width="80px"></app-skeleton>
                </div>
                <div class="col-4">
                  <app-skeleton type="text" width="60px" height="32px"></app-skeleton>
                  <app-skeleton type="text" width="80px"></app-skeleton>
                </div>
                <div class="col-4">
                  <app-skeleton type="text" width="60px" height="32px"></app-skeleton>
                  <app-skeleton type="text" width="80px"></app-skeleton>
                </div>
              </div>
            </ng-template>
          </div>
        </div>

        <hr class="my-5">

        <!-- Use Case: Loading Product List -->
        <h3 class="h5 mb-3">Use Case: Loading Product List</h3>
        <div class="row">
          <div class="col-md-4 mb-3" *ngFor="let i of [1,2,3]">
            <div class="card">
              <div class="card__body card__body--flush">
                <div *ngIf="!showSkeletons; else productSkeleton">
                  <img src="https://via.placeholder.com/400x250" alt="Product" class="w-100">
                  <div class="p-3">
                    <h5 class="mb-2">Product Name {{i}}</h5>
                    <p class="text-muted mb-2">Breve descrizione del prodotto</p>
                    <div class="d-flex justify-content-between align-items-center">
                      <span class="h5 text-primary mb-0">€ 99,00</span>
                      <button class="btn btn--sm btn--primary">Acquista</button>
                    </div>
                  </div>
                </div>
                <ng-template #productSkeleton>
                  <app-skeleton type="image"></app-skeleton>
                  <div class="p-3">
                    <app-skeleton type="text" width="70%"></app-skeleton>
                    <app-skeleton type="text" width="90%"></app-skeleton>
                    <div class="d-flex justify-content-between align-items-center mt-3">
                      <app-skeleton type="text" width="80px" height="28px"></app-skeleton>
                      <app-skeleton type="button" width="90px"></app-skeleton>
                    </div>
                  </div>
                </ng-template>
              </div>
            </div>
          </div>
        </div>

        <hr class="my-5">

        <!-- Use Case: Loading Table -->
        <h3 class="h5 mb-3">Use Case: Loading Table</h3>
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Email</th>
                <th>Ruolo</th>
                <th>Stato</th>
                <th>Azioni</th>
              </tr>
            </thead>
            <tbody>
              <ng-container *ngIf="!showSkeletons; else tableSkeleton">
                <tr>
                  <td>
                    <div class="d-flex align-items-center gap-2">
                      <img src="https://i.pravatar.cc/40?img=1" alt="User" class="rounded-circle" style="width: 40px; height: 40px;">
                      <span>Mario Rossi</span>
                    </div>
                  </td>
                  <td>mario.rossi&#64;example.com</td>
                  <td><app-badge variant="primary" size="sm">Admin</app-badge></td>
                  <td><app-status-badge status="active" size="sm">Attivo</app-status-badge></td>
                  <td>
                    <button class="btn btn--sm btn--icon btn--light">
                      <i-feather name="edit-2"></i-feather>
                    </button>
                  </td>
                </tr>
                <tr>
                  <td>
                    <div class="d-flex align-items-center gap-2">
                      <img src="https://i.pravatar.cc/40?img=2" alt="User" class="rounded-circle" style="width: 40px; height: 40px;">
                      <span>Giulia Verdi</span>
                    </div>
                  </td>
                  <td>giulia.verdi&#64;example.com</td>
                  <td><app-badge variant="secondary" size="sm">User</app-badge></td>
                  <td><app-status-badge status="active" size="sm">Attivo</app-status-badge></td>
                  <td>
                    <button class="btn btn--sm btn--icon btn--light">
                      <i-feather name="edit-2"></i-feather>
                    </button>
                  </td>
                </tr>
              </ng-container>
              <ng-template #tableSkeleton>
                <tr *ngFor="let i of [1,2,3]">
                  <td>
                    <div class="d-flex align-items-center gap-2">
                      <app-skeleton type="avatar" size="sm"></app-skeleton>
                      <app-skeleton type="text" width="120px"></app-skeleton>
                    </div>
                  </td>
                  <td><app-skeleton type="text" width="200px"></app-skeleton></td>
                  <td><app-skeleton type="button" width="60px" height="24px"></app-skeleton></td>
                  <td><app-skeleton type="button" width="70px" height="24px"></app-skeleton></td>
                  <td><app-skeleton type="button" width="40px" height="32px"></app-skeleton></td>
                </tr>
              </ng-template>
            </tbody>
          </table>
        </div>

        <hr class="my-5">

        <!-- Use Case: Loading Form -->
        <h3 class="h5 mb-3">Use Case: Loading Form</h3>
        <div class="row">
          <div class="col-md-6">
            <div class="card">
              <div class="card__body">
                <div *ngIf="!showSkeletons; else formSkeleton">
                  <div class="form-group">
                    <label class="form-label">Nome completo</label>
                    <input type="text" class="form-control" placeholder="Inserisci il nome">
                  </div>
                  <div class="form-group">
                    <label class="form-label">Email</label>
                    <input type="email" class="form-control" placeholder="Inserisci l'email">
                  </div>
                  <div class="form-group">
                    <label class="form-label">Messaggio</label>
                    <textarea class="form-control" rows="4" placeholder="Scrivi il tuo messaggio"></textarea>
                  </div>
                  <button class="btn btn--primary">Invia messaggio</button>
                </div>
                <ng-template #formSkeleton>
                  <div class="form-group">
                    <app-skeleton type="text" width="120px"></app-skeleton>
                    <app-skeleton type="input"></app-skeleton>
                  </div>
                  <div class="form-group">
                    <app-skeleton type="text" width="80px"></app-skeleton>
                    <app-skeleton type="input"></app-skeleton>
                  </div>
                  <div class="form-group">
                    <app-skeleton type="text" width="100px"></app-skeleton>
                    <app-skeleton type="text" height="100px"></app-skeleton>
                  </div>
                  <app-skeleton type="button" width="140px"></app-skeleton>
                </ng-template>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ============================================ -->
  <!-- 5. SPINNER EXAMPLES -->
  <!-- ============================================ -->
  <section class="mb-5">
    <div class="card">
      <div class="card__header">
        <h2 class="card__header__title">5. Spinner Component</h2>
      </div>
      <div class="card__body">
        
        <!-- Basic Spinners -->
        <h3 class="h5 mb-3">Basic Spinners - All Variants</h3>
        <div class="d-flex flex-wrap align-items-center gap-4 mb-4 p-4 bg-light rounded">
          <div class="text-center">
            <app-spinner variant="primary"></app-spinner>
            <small class="d-block mt-2 text-muted">Primary</small>
          </div>
          <div class="text-center">
            <app-spinner variant="secondary"></app-spinner>
            <small class="d-block mt-2 text-muted">Secondary</small>
          </div>
          <div class="text-center">
            <app-spinner variant="success"></app-spinner>
            <small class="d-block mt-2 text-muted">Success</small>
          </div>
          <div class="text-center">
            <app-spinner variant="danger"></app-spinner>
            <small class="d-block mt-2 text-muted">Danger</small>
          </div>
          <div class="text-center">
            <app-spinner variant="warning"></app-spinner>
            <small class="d-block mt-2 text-muted">Warning</small>
          </div>
          <div class="text-center">
            <app-spinner variant="dark"></app-spinner>
            <small class="d-block mt-2 text-muted">Dark</small>
          </div>
        </div>

        <!-- Light Spinner (on dark background) -->
        <div class="d-flex align-items-center gap-4 p-4 rounded mb-4" style="background-color: #1f2937;">
          <div class="text-center">
            <app-spinner variant="light"></app-spinner>
            <small class="d-block mt-2 text-white">Light</small>
          </div>
        </div>

        <hr class="my-5">

        <!-- Spinner Sizes -->
        <h3 class="h5 mb-3">Spinner Sizes</h3>
        <div class="d-flex flex-wrap align-items-center gap-4 mb-4 p-4 bg-light rounded">
          <div class="text-center">
            <app-spinner variant="primary" size="sm"></app-spinner>
            <small class="d-block mt-2 text-muted">Small</small>
          </div>
          <div class="text-center">
            <app-spinner variant="primary"></app-spinner>
            <small class="d-block mt-2 text-muted">Normal</small>
          </div>
          <div class="text-center">
            <app-spinner variant="primary" size="lg"></app-spinner>
            <small class="d-block mt-2 text-muted">Large</small>
          </div>
          <div class="text-center">
            <app-spinner variant="primary" size="xl"></app-spinner>
            <small class="d-block mt-2 text-muted">Extra Large</small>
          </div>
        </div>

        <hr class="my-5">

        <!-- Use Case: Loading Button -->
        <h3 class="h5 mb-3">Use Case: Loading Button</h3>
        <div class="d-flex flex-wrap gap-3 mb-4">
          <button class="btn btn--primary" [class.loading]="isLoading" (click)="simulateLoading()">
            <span *ngIf="!isLoading">Carica dati</span>
            <span *ngIf="isLoading" class="d-flex align-items-center gap-2">
              <app-spinner variant="light" size="sm"></app-spinner>
              Caricamento...
            </span>
          </button>

          <button class="btn btn--success" disabled>
            <span class="d-flex align-items-center gap-2">
              <app-spinner variant="light" size="sm"></app-spinner>
              Elaborazione...
            </span>
          </button>

          <button class="btn btn--outline btn--primary" disabled>
            <span class="d-flex align-items-center gap-2">
              <app-spinner variant="primary" size="sm"></app-spinner>
              Sincronizzazione...
            </span>
          </button>
        </div>

        <hr class="my-5">

        <!-- Use Case: Loading Card -->
        <h3 class="h5 mb-3">Use Case: Loading Card</h3>
        <div class="row">
          <div class="col-md-6 mb-3">
            <div class="card">
              <div class="card__body">
                <h4 class="mb-3">Caricamento dati</h4>
                <div class="text-center py-5">
                  <app-spinner variant="primary" size="lg"></app-spinner>
                  <p class="mt-3 text-muted mb-0">Attendere prego...</p>
                </div>
              </div>
            </div>
          </div>
          <div class="col-md-6 mb-3">
            <div class="card">
              <div class="card__body">
                <h4 class="mb-3">Upload in corso</h4>
                <div class="text-center py-5">
                  <app-spinner variant="success" size="lg"></app-spinner>
                  <p class="mt-3 text-muted mb-2">Upload file in corso...</p>
                  <small class="text-muted">75% completato</small>
                </div>
              </div>
            </div>
          </div>
        </div>

        <hr class="my-5">

        <!-- Use Case: Loading Overlay -->
        <h3 class="h5 mb-3">Use Case: Loading Overlay</h3>
        <div class="position-relative" style="min-height: 200px;">
          <div class="card">
            <div class="card__body">
              <h4>Contenuto della pagina</h4>
              <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
              <button class="btn btn--primary">Azione</button>
            </div>
          </div>
          
          <!-- Loading Overlay -->
          <div *ngIf="isLoading" class="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center" 
               style="background-color: rgba(255, 255, 255, 0.9); z-index: 10; border-radius: 0.5rem;">
            <div class="text-center">
              <app-spinner variant="primary" size="xl"></app-spinner>
              <p class="mt-3 text-muted mb-0">Caricamento in corso...</p>
            </div>
          </div>
        </div>

        <hr class="my-5">

        <!-- Use Case: Inline Spinner -->
        <h3 class="h5 mb-3">Use Case: Inline Spinner</h3>
        <div class="card">
          <div class="card__body">
            <div class="d-flex align-items-center gap-3 mb-3">
              <app-spinner variant="primary" size="sm"></app-spinner>
              <span>Sincronizzazione dei dati in corso...</span>
            </div>
            <div class="d-flex align-items-center gap-3 mb-3">
              <app-spinner variant="success" size="sm"></app-spinner>
              <span>Backup automatico in esecuzione</span>
            </div>
            <div class="d-flex align-items-center gap-3 mb-3">
              <app-spinner variant="warning" size="sm"></app-spinner>
              <span>Aggiornamento disponibile</span>
            </div>
            <div class="d-flex align-items-center gap-3">
              <app-spinner variant="info" size="sm"></app-spinner>
              <span>Download in corso (3 file rimanenti)</span>
            </div>
          </div>
        </div>

        <hr class="my-5">

        <!-- Use Case: List Item Loading -->
        <h3 class="h5 mb-3">Use Case: List Item Loading</h3>
        <div class="card">
          <div class="card__body card__body--flush">
            <ul class="list-group">
              <li class="list-group-item d-flex justify-content-between align-items-center">
                <div class="d-flex align-items-center gap-3">
                  <img src="https://i.pravatar.cc/40?img=3" alt="User" class="rounded-circle" style="width: 40px; height: 40px;">
                  <div>
                    <div class="fw-medium">Marco Bianchi</div>
                    <small class="text-muted">Online</small>
                  </div>
                </div>
                <app-status-badge status="active" size="sm">Attivo</app-status-badge>
              </li>
              <li class="list-group-item d-flex justify-content-between align-items-center">
                <div class="d-flex align-items-center gap-3">
                  <img src="https://i.pravatar.cc/40?img=4" alt="User" class="rounded-circle" style="width: 40px; height: 40px;">
                  <div>
                    <div class="fw-medium">Sara Neri</div>
                    <small class="text-muted">Sincronizzazione...</small>
                  </div>
                </div>
                <app-spinner variant="primary" size="sm"></app-spinner>
              </li>
              <li class="list-group-item d-flex justify-content-between align-items-center">
                <div class="d-flex align-items-center gap-3">
                  <img src="https://i.pravatar.cc/40?img=5" alt="User" class="rounded-circle" style="width: 40px; height: 40px;">
                  <div>
                    <div class="fw-medium">Luca Verdi</div>
                    <small class="text-muted">Offline</small>
                  </div>
                </div>
                <app-status-badge status="inactive" size="sm">Offline</app-status-badge>
              </li>
            </ul>
          </div>
        </div>

        <hr class="my-5">

        <!-- Use Case: Empty State with Loading -->
        <h3 class="h5 mb-3">Use Case: Empty State / First Load</h3>
        <div class="card">
          <div class="card__body">
            <div class="text-center py-5">
              <app-spinner variant="primary" size="xl"></app-spinner>
              <h4 class="mt-4 mb-2">Caricamento dashboard</h4>
              <p class="text-muted mb-0">Stiamo preparando i tuoi dati...</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="mb-5">
    <div class="card">
      <div class="card__header">
        <h2 class="card__header__title">Buttons With Focus</h2>
      </div>
      <div class="card__body">
        <!-- Stats Cards -->
        <div class="row mb-4">
          <button class="btn btn--primary btn--focus-ring">Primary Button</button>
          <button class="btn btn--danger btn--focus-ring">Danger Button</button>
          <button class="btn btn--success btn--outline btn--focus-ring">Success Outline</button>
          <button class="btn btn--warning btn--outline btn--focus-ring">warning Outline</button>

        </div>
      </div>
    </div>
  </section>

  <!-- ============================================ -->
  <!-- COMBINED USE CASE -->
  <!-- ============================================ -->
  <section class="mb-5">
    <div class="card">
      <div class="card__header">
        <h2 class="card__header__title">Use Case Completo: Dashboard con tutti i componenti</h2>
      </div>
      <div class="card__body">
        
        <!-- Stats Cards -->
        <div class="row mb-4">
          <div class="col-md-3 mb-3">
            <div class="card">
              <div class="card__body card__body--sm">
                <div class="d-flex justify-content-between align-items-start mb-2">
                  <div>
                    <div class="text-muted mb-1">Ordini Totali</div>
                    <div class="h3 mb-0">1,245</div>
                  </div>
                  <app-badge variant="success" size="sm" icon="trending-up">+12%</app-badge>
                </div>
                <app-status-badge status="active" size="sm">Sistema attivo</app-status-badge>
              </div>
            </div>
          </div>
          <div class="col-md-3 mb-3">
            <div class="card">
              <div class="card__body card__body--sm">
                <div class="d-flex justify-content-between align-items-start mb-2">
                  <div>
                    <div class="text-muted mb-1">In Lavorazione</div>
                    <div class="h3 mb-0">89</div>
                  </div>
                  <app-badge variant="warning" size="sm">Attenzione</app-badge>
                </div>
                <app-status-badge status="pending" size="sm">In attesa</app-status-badge>
              </div>
            </div>
          </div>
          <div class="col-md-3 mb-3">
            <div class="card">
              <div class="card__body card__body--sm">
                <div class="d-flex justify-content-between align-items-start mb-2">
                  <div>
                    <div class="text-muted mb-1">Completati</div>
                    <div class="h3 mb-0">1,156</div>
                  </div>
                  <app-badge variant="success" size="sm" icon="check">OK</app-badge>
                </div>
                <app-status-badge status="completed" size="sm">Completato</app-status-badge>
              </div>
            </div>
          </div>
          <div class="col-md-3 mb-3">
            <div class="card">
              <div class="card__body card__body--sm">
                <div class="d-flex justify-content-between align-items-start mb-2">
                  <div>
                    <div class="text-muted mb-1">Errori</div>
                    <div class="h3 mb-0">3</div>
                  </div>
                  <app-badge variant="danger" size="sm" icon="alert-circle">Alert</app-badge>
                </div>
                <app-status-badge status="error" size="sm">Da verificare</app-status-badge>
              </div>
            </div>
          </div>
        </div>

        <!-- Recent Orders with Accordion -->
        <div class="card mb-4">
          <div class="card__header">
            <h3 class="card__header__title">Ordini Recenti</h3>
            <div class="card__header__actions">
              <app-badge variant="primary" [pill]="true">5 nuovi</app-badge>
            </div>
          </div>
          <div class="card__body">
            <app-accordion variant="borderless" [chevron]="true">
              <app-accordion-item title="Ordine #ORD-2024-001 - Mario Rossi - € 1.250,00">
                <div class="row">
                  <div class="col-md-6">
                    <p><strong>Cliente:</strong> Mario Rossi</p>
                    <p><strong>Email:</strong> mario.rossi&#64;example.com</p>
                    <p><strong>Telefono:</strong> +39 333 1234567</p>
                  </div>
                  <div class="col-md-6">
                    <p><strong>Data ordine:</strong> 15/01/2024</p>
                    <p><strong>Metodo pagamento:</strong> Bonifico bancario</p>
                    <p>
                      <strong>Stato:</strong> 
                      <app-status-badge status="completed">Completato</app-status-badge>
                    </p>
                  </div>
                </div>
              </app-accordion-item>
              <app-accordion-item title="Ordine #ORD-2024-002 - Giulia Verdi - € 890,00">
                <div class="row">
                  <div class="col-md-6">
                    <p><strong>Cliente:</strong> Giulia Verdi</p>
                    <p><strong>Email:</strong> giulia.verdi&#64;example.com</p>
                    <p><strong>Telefono:</strong> +39 333 7654321</p>
                  </div>
                  <div class="col-md-6">
                    <p><strong>Data ordine:</strong> 16/01/2024</p>
                    <p><strong>Metodo pagamento:</strong> Carta di credito</p>
					<p>
                      <strong>Stato:</strong> 
                      <app-status-badge status="pending">In lavorazione</app-status-badge>
                    </p>
                  </div>
                </div>
                <div class="mt-3">
                  <button class="btn btn--sm btn--primary">
                    <span class="d-flex align-items-center gap-2">
                      <app-spinner variant="light" size="sm"></app-spinner>
                      Aggiorna stato
                    </span>
                  </button>
                </div>
              </app-accordion-item>
              <app-accordion-item title="Ordine #ORD-2024-003 - Luca Bianchi - € 2.100,00">
                <div class="row">
                  <div class="col-md-6">
                    <p><strong>Cliente:</strong> Luca Bianchi</p>
                    <p><strong>Email:</strong> luca.bianchi&#64;example.com</p>
                    <p><strong>Telefono:</strong> +39 333 9876543</p>
                  </div>
                  <div class="col-md-6">
                    <p><strong>Data ordine:</strong> 17/01/2024</p>
                    <p><strong>Metodo pagamento:</strong> PayPal</p>
                    <p>
                      <strong>Stato:</strong> 
                      <app-status-badge status="active">Spedito</app-status-badge>
                    </p>
                  </div>
                </div>
              </app-accordion-item>
            </app-accordion>
          </div>
        </div>

        <!-- Team Members -->
        <div class="card">
          <div class="card__header">
            <h3 class="card__header__title">Team Members</h3>
          </div>
          <div class="card__body">
            <div class="row">
              <div class="col-md-4 mb-3" *ngFor="let i of [1,2,3]">
                <div class="d-flex align-items-center gap-3 p-3 border rounded">
                  <img [src]="'https://i.pravatar.cc/60?img=' + i" alt="User" class="rounded-circle" style="width: 60px; height: 60px;">
                  <div class="flex-grow-1">
                    <h5 class="mb-1">
                      User {{ i }}
                      <app-badge *ngIf="i === 1" variant="primary" size="xs" icon="star">Pro</app-badge>
                    </h5>
                    <p class="text-muted mb-1 small">{{ i === 1 ? 'Admin' : (i === 2 ? 'Manager' : 'Developer') }}</p>
                    <app-status-badge 
                      [status]="i === 1 ? 'online' : (i === 2 ? 'pending' : 'offline')" 
                      size="sm">
                      {{ i === 1 ? 'Online' : (i === 2 ? 'Away' : 'Offline') }}
                    </app-status-badge>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  </section>

  <div class="row">
        <!-- Bottom Sheet Examples -->
        <div class="col-md-6">
          <div class="card card--shadow">
            <div class="card__header">
              <h4 class="card__header__title">Bottom Sheet Examples</h4>
            </div>
            <div class="card__body">
              <div class="d-flex flex-wrap gap-3">
                <button class="btn btn--primary" (click)="openSimpleBottomSheet()">
                  <i-feather name="arrow-up-circle"></i-feather>
                  Simple Bottom Sheet
                </button>
                
                <button class="btn btn--success" (click)="openFormBottomSheet()">
                  <i-feather name="edit"></i-feather>
                  Form Bottom Sheet
                </button>
                
                <button class="btn btn--info" (click)="openListBottomSheet()">
                  <i-feather name="list"></i-feather>
                  List Bottom Sheet
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Popover Examples -->
        <div class="col-md-6">
          <div class="card card--shadow">
            <div class="card__header">
              <h4 class="card__header__title">Popover Examples</h4>
            </div>
            <div class="card__body">
              <div class="d-flex flex-wrap gap-3">
                <app-popover 
                  content="Questo è un popover semplice"
                  position="top"
                  theme="light">
                  <button class="btn btn--primary">
                    <i-feather name="help-circle"></i-feather>
                    Hover Me
                  </button>
                </app-popover>

                <app-popover 
                  headerTitle="Info Dettagliate"
                  [showFooter]="true"
                  position="right"
                  theme="primary"
                  trigger="click">
                  <button class="btn btn--secondary">
                    <i-feather name="info"></i-feather>
                    Click Info
                  </button>
                  <div slot="body">
                    <p>Contenuto del popover con informazioni dettagliate.</p>
                    <ul>
                      <li>Punto 1</li>
                      <li>Punto 2</li>
                    </ul>
                  </div>
                  <div slot="footer">
                    <button class="btn btn--sm btn--light">Chiudi</button>
                  </div>
                </app-popover>

                <app-popover 
                  content="Popover di successo!"
                  position="bottom"
                  theme="success">
                  <button class="btn btn--success">
                    <i-feather name="check-circle"></i-feather>
                    Success
                  </button>
                </app-popover>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom Sheets -->
    <app-bottom-sheet
      #simpleSheet
      title="Bottom Sheet Semplice"
      [showFooter]="true"
      [buttons]="simpleButtons">
      <p>Questo è un bottom sheet semplice con contenuto statico.</p>
    </app-bottom-sheet>

    <app-bottom-sheet
      #formSheet
      title="Modifica Profilo"
      size="lg"
      [showFooter]="true"
      [buttons]="formButtons">
      <form class="py-3">
        <div class="form-group">
          <label class="form-label">Nome</label>
          <input type="text" class="form-control" placeholder="Inserisci il nome">
        </div>
        <div class="form-group">
          <label class="form-label">Email</label>
          <input type="email" class="form-control" placeholder="Inserisci l'email">
        </div>
        <div class="form-group">
          <label class="form-label">Telefono</label>
          <input type="tel" class="form-control" placeholder="Inserisci il telefono">
        </div>
      </form>
    </app-bottom-sheet>

    <app-bottom-sheet
      #listSheet
      title="Seleziona un'opzione"
      [showFooter]="false">
      <div class="list-group">
        <a href="#" class="list-group-item list-group-item-action" *ngFor="let item of listItems">
          <div class="d-flex align-items-center">
            <i-feather [name]="item.icon" class="me-3"></i-feather>
            <div>
              <h6 class="mb-0">{{ item.title }}</h6>
              <small class="text-muted">{{ item.description }}</small>
            </div>
          </div>
        </a>
      </div>
    </app-bottom-sheet>
</div>
  `
})
export class GenericExampleComponent {
    showSkeletons = false;
    isLoading = false;
    constructor(
        private alertService: AlertService,
        private toastService: ToastService
    ) { }



    toggleSkeletons() {
        this.showSkeletons = !this.showSkeletons;
    }

    simulateLoading() {
        this.isLoading = true;
        setTimeout(() => {
            this.isLoading = false;
        }, 3000);
    }

    showAlert(type: string) {
        switch (type) {
            case 'success':
                this.alertService.success('Operazione completata con successo!', 'Successo');
                break;
            case 'error':
                this.alertService.error('Errore durante il salvataggio dei dati.', 'Errore Critico');
                break;
            case 'warning':
                this.alertService.warning('Sei sicuro di voler procedere? L\'azione non è reversibile.', 'Attenzione');
                break;
            case 'info':
                this.alertService.info('È disponibile una nuova versione dell\'applicazione.', 'Aggiornamento');
                break;
            case 'bordered':
                this.alertService.infoBordered('Questo è un alert con bordo a sinistra.', 'Info');
                break;
            case 'shadow':
                this.alertService.successShadow('Questo alert ha un\'ombra per dargli risalto.', 'Successo');
                break;
        }
    }

    showToast(type: string) {
        switch (type) {
            case 'success':
                this.toastService.success('I dati sono stati aggiornati.');
                break;
            case 'error':
                this.toastService.error('Impossibile connettersi al server.', 'Errore di Rete');
                break;
            case 'warning':
                this.toastService.warning('Il tuo abbonamento scadrà tra 3 giorni.');
                break;
            case 'info':
                this.toastService.info('Nuovo messaggio da Luca', 'Messaggistica');
                break;
            case 'action':
                this.toastService.show({
                    type: 'info',
                    title: 'Nuovo Compito',
                    message: 'Ti è stato assegnato un nuovo compito.',
                    duration: 10000,
                    action: {
                        text: 'Visualizza',
                        callback: () => {
                            this.alertService.info("Azione dal toast eseguita!");
                        }
                    }
                });
                break;
        }
    }

    onTagRemove(tagName: string) {
        console.log('Tag removed:', tagName);
    }

    simpleButtons = [
        { text: 'Chiudi', type: 'light' },
        { text: 'Conferma', type: 'primary' }
    ];

    formButtons = [
        { text: 'Annulla', type: 'light' },
        { text: 'Salva', type: 'primary', icon: 'save' }
    ];

    listItems = [
        { icon: 'home', title: 'Dashboard', description: 'Vai alla dashboard' },
        { icon: 'user', title: 'Profilo', description: 'Visualizza il tuo profilo' },
        { icon: 'settings', title: 'Impostazioni', description: 'Configura le impostazioni' },
        { icon: 'help-circle', title: 'Aiuto', description: 'Centro assistenza' }
    ];

    @ViewChild('simpleSheet') simpleSheet!: BottomSheetComponent;
    @ViewChild('formSheet') formSheet!: BottomSheetComponent;
    @ViewChild('listSheet') listSheet!: BottomSheetComponent;

    openSimpleBottomSheet() {
        this.simpleSheet.open();
    }

    openFormBottomSheet() {
        this.formSheet.open();
    }

    openListBottomSheet() {
        this.listSheet.open();
    }
}
