import { Component, Input, Output, EventEmitter, OnInit, OnDestroy, TemplateRef, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';
import { DrawerConfig, ModalService } from '../../../services/modal.service';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Component({
  selector: 'app-drawer',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  template: `
    <!-- Drawer -->
    <div 
      class="drawer"
      [class]="drawerClasses"
      [id]="drawerId"
      [style.display]="isVisible ? 'block' : 'none'"
      [class.show]="isVisible"
      #drawerElement>

      <!-- Header -->
      <div class="drawer__header" *ngIf="showHeader">
        <h3 class="drawer__header-title">
          <ng-content select="[slot=title]"></ng-content>
          <span *ngIf="title && !hasCustomTitle">{{ title }}</span>
        </h3>
        <button 
          type="button" 
          class="drawer__header-close" 
          *ngIf="closeButton"
          (click)="close()"
          aria-label="Close">
          <i-feather name="x"></i-feather>
        </button>
      </div>

      <!-- Body -->
      <div class="drawer__body" [class]="bodyClass">
        <!-- Contenuto personalizzato tramite template -->
        <ng-content *ngIf="!contentTemplate && !htmlContent"></ng-content>
        
        <!-- Template di contenuto -->
        <ng-container *ngIf="contentTemplate" [ngTemplateOutlet]="contentTemplate" [ngTemplateOutletContext]="templateContext">
        </ng-container>
        
        <!-- Contenuto HTML diretto -->
        <div *ngIf="htmlContent" [innerHTML]="htmlContent"></div>
      </div>

      <!-- Footer -->
      <div class="drawer__footer" [class]="footerClass" *ngIf="showFooter">
        <!-- Slot per bottoni personalizzati -->
        <ng-content select="[slot=footer]"></ng-content>
        
        <!-- Bottoni predefiniti -->
        <ng-container *ngIf="buttons && buttons.length > 0">
          <button 
            *ngFor="let button of buttons; let i = index"
            type="button"
            [id]="button.id || 'drawer-btn-' + i"
            [class]="getButtonClass(button)"
            [disabled]="button.disabled"
            (click)="onButtonClick(button, $event)">
            
            <!-- Icona del bottone se specificata -->
                <i-feather 
                  *ngIf="button.icon" 
                  [name]="button.icon" 
                  size="16"
                  class="me-2">
                </i-feather>
                
                {{ button.text }}
          </button>
        </ng-container>
      </div>

    </div>

    <!-- Backdrop -->
    <div 
      class="drawer-backdrop fade"
      [class.show]="isVisible && backdrop"
      *ngIf="isVisible && backdrop"
      (click)="onBackdropClick()">
    </div>
  `,
  styleUrls: ['./drawer.component.scss']
})
export class DrawerComponent implements OnInit, OnDestroy {
  @Input() drawerId: string = '';
  @Input() title: string = '';
  @Input() position: 'left' | 'right' | 'top' | 'bottom' = 'right';
  @Input() size: 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'xxxl' | 'full' = 'md';
  @Input() backdrop: boolean = true;
  @Input() keyboard: boolean = true;
  @Input() closeButton: boolean = true;
  @Input() showHeader: boolean = true;
  @Input() showFooter: boolean = true;
  @Input() bodyClass: string = '';
  @Input() footerClass: string = '';
  @Input() cssClass: string = '';
  @Input() buttons: any[] = [];
  @Input() contentTemplate?: TemplateRef<any>;
  @Input() templateContext: any = {};
  @Input()
  set htmlContent(content: string) {
    this.safeHtmlContent = this.sanitizer.bypassSecurityTrustHtml(content);
  }
  get htmlContent(): string {
    return this.safeHtmlContent as string;
  }
  @Input() data: any = {};

  @Output() opened = new EventEmitter<void>();
  @Output() closed = new EventEmitter<any>();
  @Output() dismissed = new EventEmitter<any>();
  @Output() buttonClick = new EventEmitter<{button: any, event: Event}>();

  @ViewChild('drawerElement') drawerElement!: ElementRef;

  isVisible: boolean = false;
  hasCustomTitle: boolean = false;
  public safeHtmlContent!: SafeHtml;

  constructor(private modalService: ModalService, private sanitizer: DomSanitizer) {
    if (!this.drawerId) {
      this.drawerId = `drawer-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    }
  }

  ngOnInit() {
    // Setup keyboard events
    if (this.keyboard) {
      document.addEventListener('keydown', this.handleKeydown.bind(this));
    }
  }

  ngOnDestroy() {
    document.removeEventListener('keydown', this.handleKeydown.bind(this));
  }

  get drawerClasses(): string {
    let classes = ['drawer'];
    
    if (this.position) {
      classes.push(`drawer--${this.position}`);
    }
    
    if (this.size) {
      classes.push(`drawer--${this.size}`);
    }
    
    if (this.cssClass) {
      classes.push(this.cssClass);
    }

    return classes.join(' ');
  }

  open() {
    this.isVisible = true;
    document.body.classList.add('drawer-open');
    this.opened.emit();
  }

  close(result?: any) {
    this.isVisible = false;
    document.body.classList.remove('drawer-open');
    this.closed.emit(result);
  }

  dismiss(reason?: any) {
    this.isVisible = false;
    document.body.classList.remove('drawer-open');
    this.dismissed.emit(reason);
  }

  private handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && this.isVisible && this.keyboard) {
      this.close();
    }
  }

  onBackdropClick() {
    if (this.backdrop) {
      this.close();
    }
  }

  onButtonClick(button: any, event: Event) {
    this.buttonClick.emit({ button, event });
    
    if (button.onClick) {
      button.onClick(event, this);
    }
    
    if (button.closeOnClick !== false) {
      this.close();
    }
  }

  getButtonClass(button: any): string {
    let classes = ['btn'];
    
    if (button.type) {
      classes.push(`btn--${button.type}`);
    } else {
      classes.push('btn--primary');
    }
    
    if (button.size) {
      classes.push(`btn--${button.size}`);
    }
    
    if (button.class) {
      classes.push(button.class);
    }

    return classes.join(' ');
  }

  // Metodi statici per aprire drawer specifici
  static openFormDrawer(modalService: ModalService, config: {
    id?: string;
    title: string;
    content: string;
    position?: 'left' | 'right' | 'top' | 'bottom';
    size?: 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'xxxl' | 'full';
    buttons?: any[];
    data?: any;
    onSave?: (data: any) => void;
    onCancel?: () => void;
  }): Promise<any> {
    const drawerConfig: DrawerConfig = {
      id: config.id,
      title: config.title,
      content: config.content,
      position: config.position || 'right',
      size: config.size || 'lg',
      backdrop: true,
      keyboard: true,
      footer: true,
      buttons: config.buttons || [
        {
          text: 'Annulla',
          type: 'light',
          onClick: () => {
            if (config.onCancel) config.onCancel();
          }
        },
        {
          text: 'Salva',
          type: 'primary',
          onClick: (event: Event, drawer: any) => {
            if (config.onSave) config.onSave(config.data);
          }
        }
      ],
      data: config.data
    };

    return modalService.openDrawer(drawerConfig);
  }

  static openInfoDrawer(modalService: ModalService, config: {
    title: string;
    content: string;
    position?: 'left' | 'right' | 'top' | 'bottom';
    size?: 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'xxxl' | 'full';
    onClose?: () => void;
  }): Promise<any> {
    const drawerConfig: DrawerConfig = {
      title: config.title,
      content: config.content,
      position: config.position || 'right',
      size: config.size || 'md',
      backdrop: true,
      keyboard: true,
      footer: true,
      buttons: [
        {
          text: 'Chiudi',
          type: 'primary',
          onClick: () => {
            if (config.onClose) config.onClose();
          }
        }
      ]
    };

    return modalService.openDrawer(drawerConfig);
  }

  // Metodi helper per drawer specifici del progetto
  static openUserFormDrawer(modalService: ModalService, userData?: any): Promise<any> {
    const userFormContent = `
      <div class="tabs tabs--line">
        <div class="tabs__nav">
          <div class="tabs__item">
            <a class="tabs__link active" data-tab="basic-info">Informazioni Base</a>
          </div>
          <div class="tabs__item">
            <a class="tabs__link" data-tab="permissions-info">Ruoli & Permessi</a>
          </div>
          <div class="tabs__item">
            <a class="tabs__link" data-tab="settings-info">Impostazioni Account</a>
          </div>
        </div>
        <div class="tabs__content">
          <!-- Tab Informazioni Base -->
          <div class="tabs__pane active" id="basic-info-tab">
            <form class="py-1">
              <div class="row row-lg-gutters">
                <div class="col-md-6">
                  <div class="form-group">
                    <label class="form-label required">Nome</label>
                    <input type="text" class="form-control" id="user-first-name" required>
                  </div>
                </div>
                <div class="col-md-6">
                  <div class="form-group">
                    <label class="form-label required">Cognome</label>
                    <input type="text" class="form-control" id="user-last-name" required>
                  </div>
                </div>
              </div>
              <div class="row row-lg-gutters">
                <div class="col-md-6">
                  <div class="form-group">
                    <label class="form-label required">Email</label>
                    <input type="email" class="form-control" id="user-email" required>
                  </div>
                </div>
                <div class="col-md-6">
                  <div class="form-group">
                    <label class="form-label">Nome Visualizzato</label>
                    <input type="text" class="form-control" id="user-display-name">
                    <small class="form-text">Lascia vuoto per usare Nome e Cognome</small>
                  </div>
                </div>
              </div>
              <div class="row row-lg-gutters">
                <div class="col-md-6">
                  <div class="form-group">
                    <label class="form-label">Telefono</label>
                    <input type="tel" class="form-control" id="user-phone">
                  </div>
                </div>
                <div class="col-md-6">
                  <div class="form-group">
                    <label class="form-label">Posizione</label>
                    <input type="text" class="form-control" id="user-location">
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Note</label>
                <textarea class="form-control" id="user-notes" rows="3"></textarea>
              </div>
            </form>
          </div>
          
          <!-- Altri tab... -->
        </div>
      </div>
    `;

    return DrawerComponent.openFormDrawer(modalService, {
      title: userData ? 'Modifica Utente' : 'Nuovo Utente',
      content: userFormContent,
      size: 'lg',
      data: userData,
      onSave: (data) => {
        console.log('Salvataggio utente:', data);
        // Implementa logica di salvataggio
      }
    });
  }

  static openVmDetailsDrawer(modalService: ModalService, vmData: any): Promise<any> {
    const vmDetailsContent = `
      <div class="vm-details">
        <div class="card mb-4">
          <div class="card__header">
            <h4 class="card__header__title">Informazioni Generali</h4>
          </div>
          <div class="card__body">
            <div class="row">
              <div class="col-md-6">
                <div class="info-item">
                  <label>Nome VM:</label>
                  <span>${vmData.name}</span>
                </div>
                <div class="info-item">
                  <label>Stato:</label>
                  <span class="badge badge--${vmData.status === 'running' ? 'success' : 'danger'}">${vmData.status}</span>
                </div>
                <div class="info-item">
                  <label>Tipo Istanza:</label>
                  <span>${vmData.instanceType}</span>
                </div>
              </div>
              <div class="col-md-6">
                <div class="info-item">
                  <label>Sistema Operativo:</label>
                  <span>${vmData.os}</span>
                </div>
                <div class="info-item">
                  <label>IP Pubblico:</label>
                  <span>${vmData.publicIp}</span>
                </div>
                <div class="info-item">
                  <label>IP Privato:</label>
                  <span>${vmData.privateIp}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div class="card mb-4">
          <div class="card__header">
            <h4 class="card__header__title">Rete e Sicurezza</h4>
          </div>
          <div class="card__body">
            <!-- Contenuto rete e sicurezza -->
          </div>
        </div>
        
        <div class="card">
          <div class="card__header">
            <h4 class="card__header__title">Storage</h4>
          </div>
          <div class="card__body">
            <!-- Contenuto storage -->
          </div>
        </div>
      </div>
    `;

    return DrawerComponent.openInfoDrawer(modalService, {
      title: `Dettagli VM - ${vmData.name}`,
      content: vmDetailsContent,
      size: 'xl'
    });
  }

  static openSettingsDrawer(modalService: ModalService): Promise<any> {
    const settingsContent = `
      <div class="settings-panel">
        <div class="settings-section">
          <h5>Preferenze Generali</h5>
          <div class="form-group">
            <div class="d-flex justify-content-between align-items-center">
              <label class="form-label mb-0">Tema Scuro</label>
              <div class="switch">
                <label>
                  <input type="checkbox" id="dark-theme">
                  <span class="switch__slider"></span>
                </label>
              </div>
            </div>
          </div>
          <div class="form-group">
            <div class="d-flex justify-content-between align-items-center">
              <label class="form-label mb-0">Notifications</label>
              <div class="switch">
                <label>
                  <input type="checkbox" id="notifications" checked>
                  <span class="switch__slider"></span>
                </label>
              </div>
            </div>
          </div>
        </div>
        
        <div class="settings-section">
          <h5>Dashboard</h5>
          <div class="form-group">
            <label class="form-label">Refresh automatico</label>
            <select class="form-control">
              <option value="30">30 secondi</option>
              <option value="60" selected>1 minuto</option>
              <option value="300">5 minuti</option>
              <option value="0">Disabilitato</option>
            </select>
          </div>
        </div>
      </div>
    `;

    return DrawerComponent.openFormDrawer(modalService, {
      title: 'Impostazioni',
      content: settingsContent,
      position: 'right',
      size: 'md',
      onSave: (data) => {
        console.log('Salvataggio impostazioni:', data);
        // Implementa logica di salvataggio impostazioni
      }
    });
  }
}