// src/app/services/modal.service.ts - VERSIONE COMPLETA E CORRETTA
import { 
  Injectable, 
  ComponentRef, 
  ViewContainerRef, 
  TemplateRef,
  EnvironmentInjector
} from '@angular/core';
import { Subject, Observable } from 'rxjs';
import { ModalComponent } from '../components/shared/modal/modal.component';
import { DrawerComponent } from '../components/shared/drawer/drawer.component';

/**
 * Interfaccia per i pulsanti
 */
export interface ModalButton {
  id?: string;
  text: string;
  type?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  class?: string;
  disabled?: boolean;
  isVisible?: boolean;
  loading?: boolean;
  icon?: string;
  iconSize?: string;
  iconPosition?: 'left' | 'right',
  onClick?: (event: Event, modal: any) => void;
  closeOnClick?: boolean;
  isOutline?: boolean;
}

/**
 * Configurazione del modal
 */
export interface ModalConfig {
  id?: string;
  title?: string;
  content?: string; // Solo string, non TemplateRef
  component?: any;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  variant?: 'primary' | 'success' | 'danger' | 'warning' | 'info' | 'confirm' | 'alert';
  animation?: 'fade' | 'slide-up' | 'slide-down' | 'slide-left' | 'slide-right' | 'zoom';
  closeButton?: boolean;
  backdrop?: boolean;
  keyboard?: boolean;
  centered?: boolean;
  scrollable?: boolean;
  fullscreen?: boolean | 'sm-down' | 'md-down' | 'lg-down' | 'xl-down';
  header?: boolean;
  footer?: boolean;
  buttons?: ModalButton[];
  cssClass?: string;
  icon?: string;
  iconColor?: 'primary' | 'success' | 'danger' | 'warning' | 'info';
  iconSize?: string;
  autoClose?: number;
  destroyOnClose?: boolean;
  data?: any;
  onOpen?: () => void;
  onClose?: (result?: any) => void;
  onConfirm?: (result?: any) => void;
  onCancel?: () => void;
}

/**
 * Configurazione modal di conferma
 */
export interface ConfirmModalConfig {
  title?: string;
  message: string;
  icon?: string;
  iconColor?: 'primary' | 'success' | 'danger' | 'warning' | 'info';
  confirmText?: string;
  cancelText?: string;
  confirmType?: 'primary' | 'success' | 'danger' | 'warning' | 'info';
  size?: 'sm' | 'md' | 'lg';
  onConfirm?: () => void;
  onCancel?: () => void;
}

/**
 * Configurazione modal di alert
 */
export interface AlertModalConfig {
  title?: string;
  message: string;
  icon?: string;
  iconColor?: 'primary' | 'success' | 'danger' | 'warning' | 'info';
  buttonText?: string;
  buttonType?: 'primary' | 'success' | 'danger' | 'warning' | 'info';
  size?: 'sm' | 'md' | 'lg';
  onClose?: () => void;
}

/**
 * Configurazione modal di prompt
 */
export interface PromptModalConfig {
  title?: string;
  message?: string;
  inputType?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url';
  inputValue?: string;
  placeholder?: string;
  required?: boolean;
  confirmText?: string;
  cancelText?: string;
  size?: 'sm' | 'md' | 'lg';
  validate?: (value: string) => boolean | string;
}

/**
 * Configurazione drawer
 */
export interface DrawerConfig {
  id?: string;
  title?: string;
  content?: string; // Solo string
  component?: any;
  position?: 'left' | 'right' | 'top' | 'bottom';
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'xxxl' | 'full';
  backdrop?: boolean;
  keyboard?: boolean;
  closeButton?: boolean;
  header?: boolean;
  footer?: boolean;
  buttons?: ModalButton[];
  cssClass?: string;
  resizable?: boolean;
  data?: any;
  onOpen?: () => void;
  onClose?: (result?: any) => void;
}

/**
 * Riferimento modal corrretto
 */
export interface ModalRef {
  id: string;
  config: ModalConfig;
  componentRef: ComponentRef<ModalComponent>; // Aggiungi questo
  close: (result?: any) => void;
  dismiss: (reason?: any) => void;
  onClosed: Observable<any>;
  onDismissed: Observable<any>;
}

/**
 * Riferimento drawer
 */
export interface DrawerRef {
  id: string;
  config: DrawerConfig;
  componentRef: ComponentRef<DrawerComponent>;
  close: (result?: any) => void;
  dismiss: (reason?: any) => void;
  onClosed: Observable<any>;
  onDismissed: Observable<any>;
}

@Injectable({
  providedIn: 'root'
})
export class ModalService {
  private activeModals = new Map<string, ModalRef>();
  private activeDrawers = new Map<string, DrawerRef>();
  private modalCounter = 0;
  private drawerCounter = 0;
  private viewContainer!: ViewContainerRef;

  constructor(private environmentInjector: EnvironmentInjector) {
    this.setupGlobalEventListeners();
  }

  /**
   * Imposta il ViewContainer
   */
  setViewContainer(container: ViewContainerRef): void {
    this.viewContainer = container;
  }

  /**
   * Apre un modal generico
   */
  open(config: ModalConfig): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.viewContainer) {
        throw new Error('ViewContainer non inizializzato. Usa setViewContainer() prima.');
      }

      const modalId = config.id || this.generateId();
      
      // Crea il componente ModalComponent
      const modalRef = this.viewContainer.createComponent(ModalComponent);
      
      // Configura il componente
      this.configureModalComponent(modalRef, config, modalId);
      
      // Crea ModalRef
      const closedSubject = new Subject<any>();
      const dismissedSubject = new Subject<any>();
      
      const modalRefObj: ModalRef = {
        id: modalId,
        config: config,
        componentRef: modalRef,
        close: (result?: any) => {
          this.cleanupModal(modalId);
          closedSubject.next(result);
          closedSubject.complete();
          resolve(result);
        },
        dismiss: (reason?: any) => {
          this.cleanupModal(modalId);
          dismissedSubject.next(reason);
          dismissedSubject.complete();
          reject(reason);
        },
        onClosed: closedSubject.asObservable(),
        onDismissed: dismissedSubject.asObservable()
      };
      
      // Registra eventi
      this.setupModalEvents(modalRef, modalRefObj);
      
      // Salva riferimento e apri
      this.activeModals.set(modalId, modalRefObj);
      modalRef.instance.open();

      // Callback onOpen
      if (config.onOpen) {
        config.onOpen();
      }
    });
  }

  /**
   * Apre un drawer
   */
  openDrawer(config: DrawerConfig): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.viewContainer) {
        throw new Error('ViewContainer non inizializzato. Usa setViewContainer() prima.');
      }

      const drawerId = config.id || this.generateDrawerId();
      
      // Crea il componente DrawerComponent
      const drawerRef = this.viewContainer.createComponent(DrawerComponent);
      
      // Configura il componente
      this.configureDrawerComponent(drawerRef, config, drawerId);
      
      // Crea DrawerRef
      const closedSubject = new Subject<any>();
      const dismissedSubject = new Subject<any>();
      
      const drawerRefObj: DrawerRef = {
        id: drawerId,
        config: config,
        componentRef: drawerRef,
        close: (result?: any) => {
          this.cleanupDrawer(drawerId);
          closedSubject.next(result);
          closedSubject.complete();
          resolve(result);
        },
        dismiss: (reason?: any) => {
          this.cleanupDrawer(drawerId);
          dismissedSubject.next(reason);
          dismissedSubject.complete();
          reject(reason);
        },
        onClosed: closedSubject.asObservable(),
        onDismissed: dismissedSubject.asObservable()
      };
      
      // Registra eventi
      this.setupDrawerEvents(drawerRef, drawerRefObj);
      
      // Salva riferimento e apri
      this.activeDrawers.set(drawerId, drawerRefObj);
      drawerRef.instance.open();

      // Callback onOpen
      if (config.onOpen) {
        config.onOpen();
      }
    });
  }


  confirmNoHeaderWithIcon(config: ConfirmModalConfig): Promise<boolean> {
    const modalConfig: ModalConfig = {
      title: config.title || 'Conferma',
      content: `<div class="text-center">
        <h3 class="confirm-title mb-3">${config.title}</h3>
        <p class="confirm-text mb-4">${config.message}</p>
      </div>`,
      variant: 'confirm',
      size: config.size || 'md',
      centered: true,
      backdrop: true,
      keyboard: true,
      header: false,
      footer: true,
      icon: config.icon,
      iconColor: config.iconColor,
      buttons: [
        {
          text: config.cancelText || 'Annulla',
          type: 'light',
          onClick: (event, modal) => {
            if (config.onCancel) config.onCancel();
          },
          closeOnClick: true
        },
        {
          text: config.confirmText || 'Conferma',
          type: config.confirmType || 'primary',
          onClick: (event, modal) => {
            if (config.onConfirm) config.onConfirm();
          },
          closeOnClick: true
        }
      ]
    };

    return this.open(modalConfig);
  }

  /**
   * Modal di conferma
   */
  confirm(config: ConfirmModalConfig): Promise<boolean> {
    const modalConfig: ModalConfig = {
      title: config.title || 'Conferma',
      content: `<div class="text-center">
        <p class="confirm-text mb-4">${config.message}</p>
      </div>`,
      variant: 'confirm',
      size: config.size || 'md',
      centered: true,
      backdrop: true,
      keyboard: true,
      header: true,
      footer: true,
      icon: config.icon,
      iconColor: config.iconColor,
      buttons: [
        {
          text: config.cancelText || 'Annulla',
          type: 'light',
          onClick: (event, modal) => {
            if (config.onCancel) config.onCancel();
          },
          closeOnClick: true
        },
        {
          text: config.confirmText || 'Conferma',
          type: config.confirmType || 'primary',
          onClick: (event, modal) => {
            if (config.onConfirm) config.onConfirm();
          },
          closeOnClick: true
        }
      ]
    };

    return this.open(modalConfig);
  }

  /**
   * Modal di alert
   */
  alert(config: AlertModalConfig): Promise<void> {
    const modalConfig: ModalConfig = {
      title: config.title || 'Avviso',
      content: `<div class="text-center">
        <p class="alert-text mb-4">${config.message}</p>
      </div>`,
      variant: 'alert',
      size: config.size || 'sm',
      centered: true,
      backdrop: true,
      keyboard: true,
      header: true,
      footer: true,
      icon: config.icon,
      iconColor: config.iconColor,
      buttons: [
        {
          text: config.buttonText || 'OK',
          type: config.buttonType || 'primary',
          onClick: (event, modal) => {
            if (config.onClose) config.onClose();
          },
          closeOnClick: true
        }
      ]
    };

    return this.open(modalConfig);
  }

  /**
   * Modal di prompt
   */
  prompt(config: PromptModalConfig): Promise<string | null> {
    const inputId = `prompt-input-${Date.now()}`;
    
    const modalConfig: ModalConfig = {
      title: config.title || 'Input',
      content: `<div>
        ${config.message ? `<p class="mb-3">${config.message}</p>` : ''}
        <div class="form-group">
          <input type="${config.inputType || 'text'}" 
                 id="${inputId}" 
                 class="form-control" 
                 value="${config.inputValue || ''}" 
                 placeholder="${config.placeholder || ''}" 
                 ${config.required ? 'required' : ''}>
          <div class="invalid-feedback"></div>
        </div>
      </div>`,
      size: config.size || 'sm',
      centered: true,
      backdrop: true,
      keyboard: true,
      footer: true,
      buttons: [
        {
          text: config.cancelText || 'Annulla',
          type: 'light',
          closeOnClick: true
        },
        {
          text: config.confirmText || 'Conferma',
          type: 'primary',
          onClick: (event, modal) => {
            const input = document.getElementById(inputId) as HTMLInputElement;
            const value = input ? input.value : '';
            
            // Validazione
            if (config.validate) {
              const validationResult = config.validate(value);
              if (validationResult !== true) {
                input.classList.add('is-invalid');
                const feedback = input.parentElement?.querySelector('.invalid-feedback');
                if (feedback) {
                  feedback.textContent = typeof validationResult === 'string' ? validationResult : 'Valore non valido';
                }
                return; // Non chiudere il modal
              }
            }
            
            // Chiudi modal e restituisci valore
            modal.close(value);
          }
        }
      ],
      onOpen: () => {
        setTimeout(() => {
          const input = document.getElementById(inputId) as HTMLInputElement;
          if (input) {
            input.focus();
            input.select();
          }
        }, 100);
      }
    };

    return this.open(modalConfig);
  }

  /**
   * Metodi helper per diversi tipi di modal
   */
  success(message: string, title?: string): Promise<void> {
    return this.alert({
      title: title || 'Successo',
      message,
      icon: 'check-circle',
      iconColor: 'success',
      buttonType: 'success'
    });
  }

  error(message: string, title?: string): Promise<void> {
    return this.alert({
      title: title || 'Errore',
      message,
      icon: 'alert-circle',
      iconColor: 'danger',
      buttonType: 'danger'
    });
  }

  warning(message: string, title?: string): Promise<void> {
    return this.alert({
      title: title || 'Attenzione',
      message,
      icon: 'alert-triangle',
      iconColor: 'warning',
      buttonType: 'warning'
    });
  }

  info(message: string, title?: string): Promise<void> {
    return this.alert({
      title: title || 'Informazione',
      message,
      icon: 'info',
      iconColor: 'info',
      buttonType: 'info'
    });
  }

  /**
   * Chiude un modal specifico
   */
  closeModal(modalId: string, result?: any): void {
    const modalRef = this.activeModals.get(modalId);
    if (modalRef) {
      modalRef.close(result);
    }
  }

  /**
   * Chiude un drawer specifico
   */
  closeDrawer(drawerId: string, result?: any): void {
    const drawerRef = this.activeDrawers.get(drawerId);
    if (drawerRef) {
      drawerRef.close(result);
    }
  }

  /**
   * Chiude tutte le modali e drawer
   */
  closeAll(): void {
    this.activeModals.forEach(modalRef => modalRef.close());
    this.activeDrawers.forEach(drawerRef => drawerRef.close());
  }

  /**
   * Configura il componente modal
   */
  private configureModalComponent(
    modalRef: ComponentRef<ModalComponent>, 
    config: ModalConfig, 
    modalId: string
  ): void {
    const instance = modalRef.instance;
    
    // Proprietà base
    instance.modalId = modalId;
    instance.title = config.title || '';
    instance.size = config.size || 'md';
    instance.variant = config.variant || '';
    instance.centered = config.centered || false;
    instance.backdrop = config.backdrop !== false;
    instance.keyboard = config.keyboard !== false;
    instance.closeButton = config.closeButton !== false;
    instance.showHeader = config.header !== false;
    instance.showFooter = config.footer !== false;
    instance.buttons = config.buttons || [];
    instance.htmlContent = config.content || '';
    instance.cssClass = config.cssClass || '';
    instance.autoClose = config.autoClose;
    
    // Icona
    instance.icon = config.icon || '';
    instance.iconColor = config.iconColor || 'primary';
    instance.iconSize = config.iconSize || '48';
    
    // Dati
    instance.data = config.data || {};
  }

  /**
   * Configura il componente drawer
   */
  private configureDrawerComponent(
    drawerRef: ComponentRef<DrawerComponent>, 
    config: DrawerConfig, 
    drawerId: string
  ): void {
    const instance = drawerRef.instance;
    
    // Proprietà base
    instance.drawerId = drawerId;
    instance.title = config.title || '';
    instance.position = config.position || 'right';
    instance.size = config.size || 'md';
    instance.backdrop = config.backdrop !== false;
    instance.keyboard = config.keyboard !== false;
    instance.closeButton = config.closeButton !== false;
    instance.showHeader = config.header !== false;
    instance.showFooter = config.footer !== false;
    instance.buttons = config.buttons || [];
    instance.htmlContent = config.content || '';
    instance.cssClass = config.cssClass || '';
    
    // Dati
    instance.data = config.data || {};
  }

  /**
   * Setup eventi modal
   */
  private setupModalEvents(
    modalRef: ComponentRef<ModalComponent>,
    modalRefObj: ModalRef
  ): void {
    modalRef.instance.closed.subscribe((result) => {
      modalRefObj.close(result);
    });

    modalRef.instance.dismissed.subscribe((reason) => {
      modalRefObj.dismiss(reason);
    });

    // ✅ Rimosso: buttonClick è già gestito dal component stesso
    // La funzione onClick viene chiamata direttamente nel component
  }

  /**
   * Setup eventi drawer
   */
  private setupDrawerEvents(
    drawerRef: ComponentRef<DrawerComponent>,
    drawerRefObj: DrawerRef
  ): void {
    drawerRef.instance.closed.subscribe((result) => {
      drawerRefObj.close(result);
    });

    drawerRef.instance.dismissed.subscribe((reason) => {
      drawerRefObj.dismiss(reason);
    });

    drawerRef.instance.buttonClick.subscribe(({ button, event }) => {
      if (button.onClick) {
        button.onClick(event, drawerRefObj);
      }
    });
  }

  /**
   * Cleanup modal
   */
  private cleanupModal(modalId: string): void {
    const modalRef = this.activeModals.get(modalId);
    if (modalRef) {
      modalRef.componentRef.destroy();
      this.activeModals.delete(modalId);
    }
  }

  /**
   * Cleanup drawer
   */
  private cleanupDrawer(drawerId: string): void {
    const drawerRef = this.activeDrawers.get(drawerId);
    if (drawerRef) {
      drawerRef.componentRef.destroy();
      this.activeDrawers.delete(drawerId);
    }
  }

  /**
   * Genera ID unico per modal
   */
  private generateId(): string {
    return `modal-${++this.modalCounter}-${Date.now()}`;
  }

  /**
   * Genera ID unico per drawer
   */
  private generateDrawerId(): string {
    return `drawer-${++this.drawerCounter}-${Date.now()}`;
  }

  /**
   * Setup listeners globali
   */
  private setupGlobalEventListeners(): void {
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        this.closeTopModal();
      }
    });
  }

  /**
   * Chiude l'ultimo modal aperto
   */
  private closeTopModal(): void {
    const modalIds = Array.from(this.activeModals.keys());
    if (modalIds.length > 0) {
      const lastModalId = modalIds[modalIds.length - 1];
      this.closeModal(lastModalId);
    }
  }

  /**
   * Getter per numero modal attivi
   */
  get activeModalCount(): number {
    return this.activeModals.size;
  }

  /**
   * Getter per numero drawer attivi
   */
  get activeDrawerCount(): number {
    return this.activeDrawers.size;
  }

  /**
   * Ottieni riferimento modal
   */
  getModal(modalId: string): ModalRef | undefined {
    return this.activeModals.get(modalId);
  }

  /**
   * Ottieni riferimento drawer
   */
  getDrawer(drawerId: string): DrawerRef | undefined {
    return this.activeDrawers.get(drawerId);
  }

  /**
   * Verifica se modal è aperto
   */
  isModalOpen(modalId: string): boolean {
    const modalRef = this.activeModals.get(modalId);
    return modalRef ? modalRef.componentRef.instance.isVisible : false;
  }

  /**
   * Verifica se drawer è aperto
   */
  isDrawerOpen(drawerId: string): boolean {
    const drawerRef = this.activeDrawers.get(drawerId);
    return drawerRef ? drawerRef.componentRef.instance.isVisible : false;
  }
}