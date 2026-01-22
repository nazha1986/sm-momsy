 // src/app/components/examples/modal-example.component.ts
import { Component, OnInit, ViewContainerRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FeatherModule } from 'angular-feather';
import { ModalService } from '../../services/modal.service';

@Component({
  selector: 'app-modal-example',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FeatherModule
  ],
  template: `
    <div class="container-fluid">
      <!-- Container per modali dinamici -->
      <div class="row">
        <div class="col-12">
          <div class="card card--shadow mb-4">
            <div class="card__header">
              <h3 class="card__header__title">Modal & Drawer Examples</h3>
              <p class="card__header__subtitle">Esempi completi di utilizzo dei componenti Modal e Drawer</p>
            </div>
            <div class="card__body">
              
              <!-- Basic Modals -->
              <section class="mb-5">
                <h4 class="mb-3">Modal Base</h4>
                <div class="d-flex flex-wrap gap-2">
                  <button class="btn btn--primary" (click)="openBasicModal()">
                    <i-feather name="square"></i-feather>
                    <span>Basic Modal</span>
                  </button>
                  <button class="btn btn--primary" (click)="openModalWithForm()">
                    <i-feather name="edit"></i-feather>
                    <span>Modal con Form</span>
                  </button>
                </div>
              </section>

              <!-- Modal Sizes -->
              <section class="mb-5">
                <h4 class="mb-3">Dimensioni Modal</h4>
                <div class="d-flex flex-wrap gap-2">
                  <button class="btn btn--primary btn--sm" (click)="openModalSize('sm')">Small</button>
                  <button class="btn btn--primary" (click)="openModalSize('md')">Medium</button>
                  <button class="btn btn--primary" (click)="openModalSize('lg')">Large</button>
                  <button class="btn btn--primary" (click)="openModalSize('xl')">Extra Large</button>
                </div>
              </section>

              <!-- Modal Variants -->
              <section class="mb-5">
                <h4 class="mb-3">Varianti Modal</h4>
                <div class="d-flex flex-wrap gap-2">
                  <button class="btn btn--primary" (click)="openModalVariant('primary')">Primary</button>
                  <button class="btn btn--success" (click)="openModalVariant('success')">Success</button>
                  <button class="btn btn--danger" (click)="openModalVariant('danger')">Danger</button>
                  <button class="btn btn--warning" (click)="openModalVariant('warning')">Warning</button>
                  <button class="btn btn--info" (click)="openModalVariant('info')">Info</button>
                </div>
              </section>

              <!-- Dialog Types -->
              <section class="mb-5">
                <h4 class="mb-3">Dialog Types</h4>
                <div class="d-flex flex-wrap gap-2">
                  <button class="btn btn--primary" (click)="showAlert()">Alert</button>
                  <button class="btn btn--primary" (click)="showConfirm()">Confirm</button>
                  <button class="btn btn--primary" (click)="showPrompt()">Prompt</button>
                  <button class="btn btn--success" (click)="showSuccess()">Success</button>
                  <button class="btn btn--danger" (click)="showError()">Error</button>
                  <button class="btn btn--warning" (click)="showWarning()">Warning</button>
                  <button class="btn btn--info" (click)="showInfo()">Info</button>
                </div>
              </section>

              <!-- Drawers -->
              <section class="mb-5">
                <h4 class="mb-3">Drawers</h4>
                <div class="d-flex flex-wrap gap-2">
                  <button class="btn btn--primary" (click)="openDrawer('right', 'md')">
                    <i-feather name="sidebar"></i-feather>
                    <span>Drawer Right</span>
                  </button>
                  <button class="btn btn--primary" (click)="openDrawer('left', 'md')">
                    <i-feather name="sidebar"></i-feather>
                    <span>Drawer Left</span>
                  </button>
                </div>
                <div class="d-flex flex-wrap gap-2 mt-2">
                  <button class="btn btn--primary btn--sm" (click)="openDrawer('right', 'sm')">Drawer SM</button>
                  <button class="btn btn--primary" (click)="openDrawer('right', 'md')">Drawer MD</button>
                  <button class="btn btn--primary" (click)="openDrawer('right', 'lg')">Drawer LG</button>
                  <button class="btn btn--primary" (click)="openDrawer('right', 'xl')">Drawer XL</button>
                  <button class="btn btn--primary" (click)="openDrawer('right', 'full')">Drawer Full</button>
                </div>
              </section>

              <!-- Complex Examples -->
              <section class="mb-5">
                <h4 class="mb-3">Esempi Complessi</h4>
                <div class="d-flex flex-wrap gap-2">
                  <button class="btn btn--primary" (click)="openUserFormModal()">
                    <i-feather name="user-plus"></i-feather>
                    <span>Crea Utente</span>
                  </button>
                  <button class="btn btn--primary" (click)="openVMWizardModal()">
                    <i-feather name="server"></i-feather>
                    <span>Crea VM (Wizard)</span>
                  </button>
                </div>
              </section>

              <!-- VM Management Examples (dalla nuova dashboard) -->
              <section class="mb-5">
                <h4 class="mb-3">VM Management Examples</h4>
                <div class="d-flex flex-wrap gap-2">
                  <button class="btn btn--success" (click)="handleVmAction('start')">
                    <i-feather name="play-circle"></i-feather>
                    <span>Avvia VM</span>
                  </button>
                  <button class="btn btn--warning" (click)="handleVmAction('stop')">
                    <i-feather name="stop-circle"></i-feather>
                    <span>Arresta VM</span>
                  </button>
                  <button class="btn btn--warning" (click)="handleVmAction('restart')">
                    <i-feather name="refresh-cw"></i-feather>
                    <span>Riavvia VM</span>
                  </button>
                  <button class="btn btn--danger" (click)="handleVmAction('delete')">
                    <i-feather name="trash-2"></i-feather>
                    <span>Elimina VM</span>
                  </button>
                </div>
              </section>

              <!-- Advanced Form Examples -->
              <section class="mb-5">
                <h4 class="mb-3">Form Avanzati</h4>
                <div class="d-flex flex-wrap gap-2">
                  <button class="btn btn--primary" (click)="openCreateVmModal()">
                    <i-feather name="plus-square"></i-feather>
                    <span>Crea VM Completa</span>
                  </button>
                  <button class="btn btn--primary" (click)="openUserFormDrawer()">
                    <i-feather name="user-plus"></i-feather>
                    <span>Form Utente (Drawer)</span>
                  </button>
                </div>
              </section>

              <!-- Info Drawers -->
              <section class="mb-5">
                <h4 class="mb-3">Info Drawers</h4>
                <div class="d-flex flex-wrap gap-2">
                  <button class="btn btn--info" (click)="openVmDetailsDrawer()">
                    <i-feather name="info"></i-feather>
                    <span>Dettagli VM</span>
                  </button>
                  <button class="btn btn--light" (click)="openSettingsDrawer()">
                    <i-feather name="settings"></i-feather>
                    <span>Impostazioni</span>
                  </button>
                </div>
              </section>

              <!-- Utility Examples -->
              <section class="mb-5">
                <h4 class="mb-3">Utilities</h4>
                <div class="d-flex flex-wrap gap-2">
                  <button class="btn btn--primary" (click)="demonstrateAllFeatures()">
                    <i-feather name="play"></i-feather>
                    <span>Demo Completa</span>
                  </button>
                  <button class="btn btn--primary" (click)="showDifferentModals()">
                    <i-feather name="layers"></i-feather>
                    <span>Sequenza Modal</span>
                  </button>
                </div>
              </section>

              <!-- Advanced Examples -->
              <section class="mb-5">
                <h4 class="mb-3">Esempi Avanzati</h4>
                <div class="d-flex flex-wrap gap-2">
                  <button class="btn btn--danger" (click)="openAdvancedConfirmModal()">
                    <i-feather name="alert-triangle"></i-feather>
                    <span>Conferma Critica</span>
                  </button>
                  <button class="btn btn--info" (click)="openMultiStepWizard()">
                    <i-feather name="navigation"></i-feather>
                    <span>Wizard Multi-Step</span>
                  </button>
                  <button class="btn btn--success" (click)="openFormValidationExample()">
                    <i-feather name="check-square"></i-feather>
                    <span>Validazione Form</span>
                  </button>
                  <button class="btn btn--warning" (click)="openNestedModalExample()">
                    <i-feather name="layers"></i-feather>
                    <span>Modal Annidati</span>
                  </button>
                </div>
              </section>

            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .gap-2 {
      gap: 0.5rem;
    }
    
    section {
      padding: 1.5rem 0;
      border-bottom: 1px solid #e5e7eb;
      
      &:last-child {
        border-bottom: none;
      }
    }
  `]
})
export class ModalExampleComponent implements OnInit {
  @ViewChild('viewContainer', { read: ViewContainerRef }) viewContainer!: ViewContainerRef;

  // Dati mock per esempi VM
  mockVmData = {
    id: 'vm-demo-1',
    name: 'web-server-demo',
    status: 'running',
    instanceType: 't2.medium',
    publicIp: '54.123.45.67',
    privateIp: '10.0.1.10',
    os: 'Ubuntu 22.04 LTS',
    region: 'eu-west-1',
    createdAt: '2025-01-01'
  };

  constructor(private modalService: ModalService) {}

  ngOnInit(): void {
    // Setup ViewContainer per il servizio
    setTimeout(() => {
      if (this.viewContainer) {
        this.modalService.setViewContainer(this.viewContainer);
      }
    });
  }

  // ==================== BASIC MODALS ====================
  
  async openBasicModal(): Promise<void> {
    try {
      await this.modalService.open({
        title: 'Modal Base',
        content: `
          <p>Questo è un modal base con contenuto semplice.</p>
          <p>Puoi includere qualsiasi contenuto HTML qui.</p>
        `,
        size: 'md',
        buttons: [
          {
            text: 'Chiudi',
            type: 'light',
            closeOnClick: true
          },
          {
            text: 'Conferma',
            type: 'primary',
            closeOnClick: true,
            onClick: () => {
              console.log('Confermato!');
            }
          }
        ]
      });
    } catch (error) {
      console.log('Modal chiuso');
    }
  }

  async openModalWithForm(): Promise<void> {
    try {
      await this.modalService.open({
        title: 'Form Modal',
        content: `
          <form id="exampleForm">
            <div class="form-group">
              <label class="form-label required">Nome</label>
              <input type="text" class="form-control" required>
            </div>
            <div class="form-group">
              <label class="form-label required">Email</label>
              <input type="email" class="form-control" required>
            </div>
            <div class="form-group">
              <label class="form-label">Messaggio</label>
              <textarea class="form-control" rows="3"></textarea>
            </div>
          </form>
        `,
        size: 'md',
        buttons: [
          {
            text: 'Annulla',
            type: 'light',
            closeOnClick: true
          },
          {
            text: 'Salva',
            type: 'primary',
            closeOnClick: true,
            onClick: () => {
              console.log('Form salvato!');
            }
          }
        ]
      });
    } catch (error) {
      console.log('Modal form chiuso');
    }
  }

  // ==================== MODAL SIZES ====================
  
  async openModalSize(size: 'sm' | 'md' | 'lg' | 'xl'): Promise<void> {
    try {
      await this.modalService.open({
        title: `Modal ${size.toUpperCase()}`,
        content: `<p>Questo è un modal di dimensione <strong>${size}</strong>.</p>`,
        size: size,
        buttons: [
          {
            text: 'Chiudi',
            type: 'primary',
            closeOnClick: true
          }
        ]
      });
    } catch (error) {
      console.log(`Modal ${size} chiuso`);
    }
  }

  // ==================== MODAL VARIANTS ====================
  
  async openModalVariant(variant: 'primary' | 'success' | 'danger' | 'warning' | 'info'): Promise<void> {
    try {
      await this.modalService.open({
        title: `Modal ${variant.charAt(0).toUpperCase() + variant.slice(1)}`,
        content: `<p>Modal con variante <strong>${variant}</strong>.</p>`,
        variant: variant,
        size: 'md',
        buttons: [
          {
            text: 'Chiudi',
            type: variant === 'warning' ? 'warning' : variant === 'danger' ? 'danger' : 'primary',
            closeOnClick: true
          }
        ]
      });
    } catch (error) {
      console.log(`Modal ${variant} chiuso`);
    }
  }

  // ==================== DIALOG TYPES ====================
  
  async showAlert(): Promise<void> {
    try {
      await this.modalService.alert({
        title: 'Informazione',
        message: 'Questa è una notifica informativa.',
        buttonText: 'OK'
      });
      console.log('Alert chiuso');
    } catch (error) {
      console.log('Alert error');
    }
  }

  async showConfirm(): Promise<void> {
    try {
      const result = await this.modalService.confirm({
        title: 'Conferma Azione',
        message: 'Sei sicuro di voler procedere con questa azione?',
        confirmText: 'Conferma',
        cancelText: 'Annulla'
      });
      console.log('Risultato:', result ? 'Confermato' : 'Annullato');
    } catch (error) {
      console.log('Confirm annullato');
    }
  }

  async showPrompt(): Promise<void> {
    try {
      const result = await this.modalService.prompt({
        title: 'Inserisci Valore',
        message: 'Inserisci il tuo nome:',
        inputType: 'text',
        placeholder: 'Nome',
        validate: (value: string) => {
          return value.length > 0 ? true : 'Il campo non può essere vuoto';
        }
      });
      
      if (result) {
        console.log('Valore inserito:', result);
      }
    } catch (error) {
      console.log('Prompt annullato');
    }
  }

  async showSuccess(): Promise<void> {
    try {
      await this.modalService.success('Operazione completata con successo!');
    } catch (error) {
      console.log('Success modal chiuso');
    }
  }

  async showError(): Promise<void> {
    try {
      await this.modalService.error('Si è verificato un errore durante l\'operazione.');
    } catch (error) {
      console.log('Error modal chiuso');
    }
  }

  async showWarning(): Promise<void> {
    try {
      await this.modalService.warning('Attenzione: questa azione potrebbe avere conseguenze.');
    } catch (error) {
      console.log('Warning modal chiuso');
    }
  }

  async showInfo(): Promise<void> {
    try {
      await this.modalService.info('Questa è un\'informazione importante.');
    } catch (error) {
      console.log('Info modal chiuso');
    }
  }

  // ==================== DRAWERS ====================
  
  async openDrawer(position: 'left' | 'right', size: 'sm' | 'md' | 'lg' | 'xl' | 'full'): Promise<void> {
    try {
      await this.modalService.openDrawer({
        title: `Drawer ${position} - ${size}`,
        position: position,
        size: size,
        content: `
          <p>Questo è un drawer aperto sulla ${position === 'left' ? 'sinistra' : 'destra'}.</p>
          <p>Dimensione: <strong>${size}</strong></p>
          <div class="form-group mt-4">
            <label class="form-label">Campo esempio</label>
            <input type="text" class="form-control" placeholder="Inserisci del testo">
          </div>
        `,
        buttons: [
          {
            text: 'Annulla',
            type: 'light',
            closeOnClick: true
          },
          {
            text: 'Salva',
            type: 'primary',
            closeOnClick: true,
            onClick: () => {
              console.log('Drawer salvato');
            }
          }
        ]
      });
    } catch (error) {
      console.log(`Drawer ${position} ${size} chiuso`);
    }
  }

  // ==================== COMPLEX EXAMPLES ====================
  
  async openUserFormModal(): Promise<void> {
    try {
      await this.modalService.open({
        title: 'Nuovo Utente',
        content: `
          <div class="row">
            <div class="col-md-6">
              <div class="form-group">
                <label class="form-label required">Nome</label>
                <input type="text" class="form-control" required>
              </div>
            </div>
            <div class="col-md-6">
              <div class="form-group">
                <label class="form-label required">Cognome</label>
                <input type="text" class="form-control" required>
              </div>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label required">Email</label>
            <input type="email" class="form-control" required>
          </div>
          <div class="form-group">
            <label class="form-label required">Ruolo</label>
            <select class="form-control" required>
              <option>Amministratore</option>
              <option>Manager</option>
              <option>Sviluppatore</option>
              <option>Visualizzatore</option>
            </select>
          </div>
        `,
        size: 'lg',
        buttons: [
          {
            text: 'Annulla',
            type: 'light',
            closeOnClick: true
          },
          {
            text: 'Salva Utente',
            type: 'primary',
            closeOnClick: true,
            onClick: () => {
              console.log('Utente salvato');
            }
          }
        ]
      });
    } catch (error) {
      console.log('User form modal chiuso');
    }
  }

  async openVMWizardModal(): Promise<void> {
    try {
      await this.modalService.open({
        title: 'Crea Macchina Virtuale',
        content: `
          <div class="wizard">
            <div class="wizard-steps mb-4">
              <div class="wizard-step wizard-step--active">
                <div class="wizard-step__indicator">
                  <span class="number">1</span>
                </div>
                <div class="wizard-step__title">Configurazione Base</div>
              </div>
              <div class="wizard-step">
                <div class="wizard-step__indicator">
                  <span class="number">2</span>
                </div>
                <div class="wizard-step__title">Rete & Sicurezza</div>
              </div>
              <div class="wizard-step">
                <div class="wizard-step__indicator">
                  <span class="number">3</span>
                </div>
                <div class="wizard-step__title">Storage</div>
              </div>
            </div>
            
            <div class="wizard-content">
              <div class="row">
                <div class="col-md-6">
                  <div class="form-group">
                    <label class="form-label required">Nome VM</label>
                    <input type="text" class="form-control" placeholder="web-server-01">
                  </div>
                </div>
                <div class="col-md-6">
                  <div class="form-group">
                    <label class="form-label required">Regione</label>
                    <select class="form-control">
                      <option>EU West (Ireland)</option>
                      <option>EU Central (Frankfurt)</option>
                      <option>US East (N. Virginia)</option>
                    </select>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label required">Sistema Operativo</label>
                <select class="form-control">
                  <option>Ubuntu 22.04 LTS</option>
                  <option>Debian 11</option>
                  <option>Windows Server 2022</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label required">Tipo Istanza</label>
                <select class="form-control">
                  <option>t2.micro (1 vCPU, 1 GB RAM)</option>
                  <option>t2.small (1 vCPU, 2 GB RAM)</option>
                  <option>t2.medium (2 vCPU, 4 GB RAM)</option>
                  <option>t2.large (2 vCPU, 8 GB RAM)</option>
                </select>
              </div>
            </div>
          </div>
        `,
        size: 'lg',
        buttons: [
          {
            text: 'Annulla',
            type: 'light',
            closeOnClick: true
          },
          {
            text: 'Indietro',
            type: 'light',
            onClick: () => {
              console.log('Step precedente');
            }
          },
          {
            text: 'Avanti',
            type: 'primary',
            onClick: () => {
              console.log('Step successivo');
            }
          },
          {
            text: 'Crea VM',
            type: 'success',
            closeOnClick: true,
            onClick: () => {
              console.log('VM creata');
            }
          }
        ]
      });
    } catch (error) {
      console.log('VM Wizard modal chiuso');
    }
  }

   // ==================== METODI AGGIUNTIVI ====================

  async demonstrateAllFeatures(): Promise<void> {
    // Esempio sequenza di modal per dimostrare tutte le funzionalità
    try {
      // 1. Modal di benvenuto
      await this.modalService.info('Benvenuto nella demo completa dei modal!');
      
      // 2. Prompt per nome utente
      const userName = await this.modalService.prompt({
        title: 'Personalizzazione',
        message: 'Come ti chiami?',
        placeholder: 'Il tuo nome',
        required: true
      });
      
      if (userName) {
        // 3. Modal di conferma personalizzato
        const proceed = await this.modalService.confirm({
          title: `Ciao ${userName}!`,
          message: 'Vuoi procedere con la demo completa?',
          icon: 'user',
          iconColor: 'success',
          confirmText: 'Sì, procedi',
          cancelText: 'No, grazie'
        });
        
        if (proceed) {
          // 4. Serie di demo
          await this.modalService.success('Perfetto! Iniziamo la demo...');
          
          // Demo sizes
          for (const size of ['sm', 'md', 'lg', 'xl'] as const) {
            await this.openModalSize(size);
          }
          
          // Demo variants
          for (const variant of ['primary', 'success', 'danger', 'warning', 'info'] as const) {
            await this.openModalVariant(variant);
          }
          
          // Demo drawers
          await this.openDrawer('right', 'md');
          await this.openDrawer('left', 'lg');
          
          // Final success
          await this.modalService.success(`Grazie ${userName}! Demo completata con successo!`);
        }
      }
    } catch (error) {
      console.log('Demo interrotta dall\'utente');
    }
  }

  // ==================== VM MANAGEMENT EXAMPLES (dalla nuova dashboard) ====================

  async handleVmAction(action: string): Promise<void> {
    const vm = this.mockVmData;
    
    try {
      // Usa il metodo helper statico del ModalComponent per VM actions
      const confirmed = await this.openVmActionModal(action, vm.name, vm.id);
      
      if (confirmed) {
        // Simula chiamata API
        await this.simulateApiCall(action, vm);
        
        // Mostra notifica di successo
        switch (action) {
          case 'start':
            await this.modalService.success(`La VM "${vm.name}" è stata avviata con successo`);
            break;
          case 'stop':
            await this.modalService.success(`La VM "${vm.name}" è stata arrestata con successo`);
            break;
          case 'restart':
            await this.modalService.success(`La VM "${vm.name}" è stata riavviata con successo`);
            break;
          case 'delete':
            await this.modalService.success(`La VM "${vm.name}" è stata eliminata con successo`);
            break;
        }
      }
    } catch (error) {
      await this.modalService.error(`Errore durante l'operazione: ${error}`);
    }
  }

  private async openVmActionModal(action: string, vmName: string, vmId: string): Promise<boolean> {
    let config: any = {};

    switch (action) {
      case 'start':
        config = {
          title: `Avvia ${vmName}`,
          message: `Sei sicuro di voler avviare la VM "${vmName}"?`,
          icon: 'alert-triangle',
          iconColor: 'success',
          confirmText: 'Avvia',
          confirmType: 'success'
        };
        break;

      case 'stop':
        config = {
          title: `Arresta ${vmName}`,
          message: `Sei sicuro di voler arrestare la VM "${vmName}"? I servizi in esecuzione potrebbero essere interrotti.`,
          icon: 'alert-triangle',
          iconColor: 'warning',
          confirmText: 'Arresta',
          confirmType: 'warning'
        };
        break;

      case 'restart':
        config = {
          title: `Riavvia ${vmName}`,
          message: `Sei sicuro di voler riavviare la VM "${vmName}"? I servizi in esecuzione saranno temporaneamente interrotti.`,
          icon: 'refresh-cw',
          iconColor: 'warning',
          confirmText: 'Riavvia',
          confirmType: 'warning'
        };
        break;

      case 'delete':
        config = {
          title: `Elimina ${vmName}`,
          message: `Sei sicuro di voler eliminare definitivamente la VM "${vmName}"? Questa azione non può essere annullata.`,
          icon: 'trash-2',
          iconColor: 'danger',
          confirmText: 'Elimina',
          confirmType: 'danger'
        };
        break;

      default:
        config = {
          title: 'Conferma azione',
          message: `Confermi di voler eseguire questa azione sulla VM "${vmName}"?`,
          icon: 'help-circle',
          iconColor: 'primary',
          confirmText: 'Conferma',
          confirmType: 'primary'
        };
    }

    return await this.modalService.confirmNoHeaderWithIcon(config);
  }

  // Modale per creare nuova VM (dalla dashboard)
  async openCreateVmModal(): Promise<void> {
    const vmFormContent = `
      <div class="wizard">
        <div class="wizard-steps">
          <div class="wizard-step wizard-step--active">
            <div class="wizard-step__indicator">
              <span class="number">1</span>
              <i-feather name="check" class="icon"></i-feather>
            </div>
            <div class="wizard-step__title">Informazioni Base</div>
          </div>
          <div class="wizard-step">
            <div class="wizard-step__indicator">
              <span class="number">2</span>
              <i-feather name="check" class="icon"></i-feather>
            </div>
            <div class="wizard-step__title">Rete & Sicurezza</div>
          </div>
          <div class="wizard-step">
            <div class="wizard-step__indicator">
              <span class="number">3</span>
              <i-feather name="check" class="icon"></i-feather>
            </div>
            <div class="wizard-step__title">Storage</div>
          </div>
          <div class="wizard-step">
            <div class="wizard-step__indicator">
              <span class="number">4</span>
              <i-feather name="check" class="icon"></i-feather>
            </div>
            <div class="wizard-step__title">Revisione</div>
          </div>
        </div>
        
        <div class="wizard-content mt-4">
          <div class="wizard-content__pane active">
            <h5 class="mb-3">Informazioni VM</h5>
            <div class="row row-lg-gutters">
              <div class="col-12 col-md-6">
                <div class="form-group">
                  <label class="form-label required">Nome VM</label>
                  <input type="text" class="form-control" id="vm-name" placeholder="Es. web-server-01">
                  <div class="form-text">Il nome deve essere univoco e descrivere la funzione della VM.</div>
                </div>
              </div>
              <div class="col-12 col-md-6">
                <div class="form-group">
                  <label class="form-label required">Regione</label>
                  <select class="form-control" id="vm-region" required>
                    <option value="eu-west-1">EU West (Ireland)</option>
                    <option value="eu-central-1">EU Central (Frankfurt)</option>
                    <option value="us-east-1">US East (N. Virginia)</option>
                    <option value="us-west-1">US West (N. California)</option>
                  </select>
                </div>
              </div>
            </div>
            
            <div class="row mt-3">
              <div class="col-12 col-md-6">
                <div class="form-group">
                  <label class="form-label required">Tipo istanza</label>
                  <select class="form-control" id="vm-instance-type" required>
                    <optgroup label="General Purpose">
                      <option value="t2.micro">t2.micro (1 vCPU, 1 GB RAM)</option>
                      <option value="t2.small">t2.small (1 vCPU, 2 GB RAM)</option>
                      <option value="t2.medium">t2.medium (2 vCPU, 4 GB RAM)</option>
                      <option value="t2.large">t2.large (2 vCPU, 8 GB RAM)</option>
                    </optgroup>
                    <optgroup label="Compute Optimized">
                      <option value="c5.large">c5.large (2 vCPU, 4 GB RAM)</option>
                      <option value="c5.xlarge">c5.xlarge (4 vCPU, 8 GB RAM)</option>
                    </optgroup>
                  </select>
                </div>
              </div>
              <div class="col-12 col-md-6">
                <div class="form-group">
                  <label class="form-label required">Sistema Operativo</label>
                  <select class="form-control" id="vm-os" required>
                    <optgroup label="Linux">
                      <option value="ubuntu-22.04">Ubuntu 22.04 LTS</option>
                      <option value="ubuntu-20.04">Ubuntu 20.04 LTS</option>
                      <option value="debian-11">Debian 11</option>
                      <option value="centos-7">CentOS 7</option>
                    </optgroup>
                    <optgroup label="Windows">
                      <option value="windows-2022">Windows Server 2022</option>
                      <option value="windows-2019">Windows Server 2019</option>
                    </optgroup>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>`;

    try {
      await this.modalService.open({
        title: 'Nuova Virtual Machine',
        content: vmFormContent,
        size: 'lg',
        buttons: [
          {
            text: 'Annulla',
            type: 'light',
            closeOnClick: true
          },
          {
            text: 'Indietro',
            type: 'light',
            onClick: () => {
              console.log('Step precedente');
            }
          },
          {
            text: 'Avanti',
            type: 'primary',
            onClick: () => {
              console.log('Step successivo');
            }
          },
          {
            text: 'Crea VM',
            type: 'success',
            closeOnClick: true,
            onClick: () => {
              console.log('Creazione VM');
              this.createNewVm();
            }
          }
        ]
      });
    } catch (error) {
      console.log('Modal creation canceled');
    }
  }

  // Drawer per form utente (dalla dashboard)
  async openUserFormDrawer(): Promise<void> {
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
          
          <!-- Tab Ruoli & Permessi -->
          <div class="tabs__pane" id="permissions-info-tab">
            <form class="py-1">
              <div class="form-group">
                <label class="form-label required">Ruolo Principale</label>
                <select class="form-control" required>
                  <option value="">Seleziona ruolo...</option>
                  <option value="admin">Amministratore</option>
                  <option value="manager">Manager</option>
                  <option value="developer">Sviluppatore</option>
                  <option value="viewer">Visualizzatore</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Permessi Aggiuntivi</label>
                <div class="form-checks">
                  <div class="form-check">
                    <input type="checkbox" class="form-check-input" id="perm-users">
                    <label class="form-check-label" for="perm-users">Gestione Utenti</label>
                  </div>
                  <div class="form-check">
                    <input type="checkbox" class="form-check-input" id="perm-vms">
                    <label class="form-check-label" for="perm-vms">Gestione VM</label>
                  </div>
                  <div class="form-check">
                    <input type="checkbox" class="form-check-input" id="perm-billing">
                    <label class="form-check-label" for="perm-billing">Fatturazione</label>
                  </div>
                </div>
              </div>
            </form>
          </div>
          
          <!-- Tab Impostazioni -->
          <div class="tabs__pane" id="settings-info-tab">
            <form class="py-1">
              <div class="form-group">
                <div class="d-flex justify-content-between align-items-center">
                  <label class="form-label mb-0">Account Attivo</label>
                  <div class="switch">
                    <label>
                      <input type="checkbox" checked>
                      <span class="switch__slider"></span>
                    </label>
                  </div>
                </div>
              </div>
              <div class="form-group">
                <div class="d-flex justify-content-between align-items-center">
                  <label class="form-label mb-0">Notifiche Email</label>
                  <div class="switch">
                    <label>
                      <input type="checkbox" checked>
                      <span class="switch__slider"></span>
                    </label>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    try {
      await this.modalService.openDrawer({
        title: 'Nuovo Utente',
        content: userFormContent,
        position: 'right',
        size: 'lg',
        buttons: [
          {
            text: 'Annulla',
            type: 'light',
            closeOnClick: true
          },
          {
            text: 'Salva Utente',
            type: 'primary',
            closeOnClick: true,
            onClick: () => {
              console.log('Salvataggio utente');
            }
          }
        ]
      });
    } catch (error) {
      console.log('User form drawer chiuso');
    }
  }

  // Drawer per dettagli VM (dalla dashboard)
  async openVmDetailsDrawer(): Promise<void> {
    const vm = this.mockVmData;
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
                  <span>${vm.name}</span>
                </div>
                <div class="info-item">
                  <label>Stato:</label>
                  <span class="badge badge--${vm.status === 'running' ? 'success' : 'danger'}">${vm.status}</span>
                </div>
                <div class="info-item">
                  <label>Tipo Istanza:</label>
                  <span>${vm.instanceType}</span>
                </div>
              </div>
              <div class="col-md-6">
                <div class="info-item">
                  <label>Sistema Operativo:</label>
                  <span>${vm.os}</span>
                </div>
                <div class="info-item">
                  <label>IP Pubblico:</label>
                  <span>${vm.publicIp}</span>
                </div>
                <div class="info-item">
                  <label>IP Privato:</label>
                  <span>${vm.privateIp}</span>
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
            <div class="info-item">
              <label>Regione:</label>
              <span>${vm.region}</span>
            </div>
            <div class="info-item">
              <label>Security Groups:</label>
              <span>default, web-server-sg</span>
            </div>
            <div class="info-item">
              <label>VPC:</label>
              <span>vpc-12345678</span>
            </div>
            <div class="info-item">
              <label>Subnet:</label>
              <span>subnet-abcdefgh</span>
            </div>
          </div>
        </div>
        
        <div class="card">
          <div class="card__header">
            <h4 class="card__header__title">Storage</h4>
          </div>
          <div class="card__body">
            <div class="info-item">
              <label>Root Volume:</label>
              <span>20 GB SSD (gp3)</span>
            </div>
            <div class="info-item">
              <label>Additional Volumes:</label>
              <span>100 GB SSD (gp3) - /data</span>
            </div>
            <div class="info-item">
              <label>Backup:</label>
              <span class="badge badge--success">Attivo</span>
            </div>
          </div>
        </div>
      </div>
    `;

    try {
      await this.modalService.openDrawer({
        title: `Dettagli VM - ${vm.name}`,
        content: vmDetailsContent,
        position: 'right',
        size: 'xl',
        buttons: [
          {
            text: 'Chiudi',
            type: 'primary',
            closeOnClick: true
          }
        ]
      });
    } catch (error) {
      console.log('VM details drawer chiuso');
    }
  }

  // Drawer per impostazioni (dalla dashboard)
  async openSettingsDrawer(): Promise<void> {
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
              <label class="form-label mb-0">Notifiche</label>
              <div class="switch">
                <label>
                  <input type="checkbox" id="notifications" checked>
                  <span class="switch__slider"></span>
                </label>
              </div>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Lingua</label>
            <select class="form-control">
              <option value="it">Italiano</option>
              <option value="en">English</option>
              <option value="es">Español</option>
              <option value="fr">Français</option>
            </select>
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
          <div class="form-group">
            <label class="form-label">Elementi per pagina</label>
            <select class="form-control">
              <option value="10">10</option>
              <option value="25" selected>25</option>
              <option value="50">50</option>
              <option value="100">100</option>
            </select>
          </div>
        </div>
        
        <div class="settings-section">
          <h5>Sicurezza</h5>
          <div class="form-group">
            <div class="d-flex justify-content-between align-items-center">
              <label class="form-label mb-0">Autenticazione a due fattori</label>
              <div class="switch">
                <label>
                  <input type="checkbox" id="two-factor" checked>
                  <span class="switch__slider"></span>
                </label>
              </div>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Timeout sessione</label>
            <select class="form-control">
              <option value="30">30 minuti</option>
              <option value="60" selected>1 ora</option>
              <option value="240">4 ore</option>
              <option value="480">8 ore</option>
            </select>
          </div>
        </div>
      </div>
    `;

    try {
      await this.modalService.openDrawer({
        title: 'Impostazioni',
        content: settingsContent,
        position: 'right',
        size: 'md',
        buttons: [
          {
            text: 'Annulla',
            type: 'light',
            closeOnClick: true
          },
          {
            text: 'Salva Impostazioni',
            type: 'primary',
            closeOnClick: true,
            onClick: () => {
              console.log('Salvataggio impostazioni');
            }
          }
        ]
      });
    } catch (error) {
      console.log('Settings drawer chiuso');
    }
  }

  // ==================== METODI DI SUPPORTO ====================

  private async simulateApiCall(action: string, vm: any): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log(`API call: ${action} VM ${vm.name}`);
        resolve();
      }, 1000);
    });
  }

  private createNewVm(): void {
    const newVm = {
      id: `vm-${Date.now()}`,
      name: 'new-vm-demo',
      status: 'pending',
      instanceType: 't2.micro',
      publicIp: '0.0.0.0',
      privateIp: '10.0.1.100',
      os: 'Ubuntu 22.04 LTS',
      region: 'eu-west-1',
      createdAt: new Date().toISOString().split('T')[0]
    };

    console.log('Nuova VM creata:', newVm);
    
    // Simula processo di creazione
    setTimeout(() => {
      newVm.status = 'running';
      newVm.publicIp = `54.123.45.${Math.floor(Math.random() * 255)}`;
      this.modalService.success(`La VM "${newVm.name}" è stata creata con successo!`);
    }, 3000);
  }

  // Metodi per dimostrare le diverse tipologie di modal (dalla dashboard)
  async showDifferentModals(): Promise<void> {
    try {
      // Modal di successo
      await this.modalService.success('Operazione completata con successo!');
      
      // Modal di errore
      await this.modalService.error('Si è verificato un errore durante l\'operazione');
      
      // Modal di warning
      await this.modalService.warning('Attenzione: questa azione potrebbe avere conseguenze');
      
      // Modal di info
      await this.modalService.info('Informazione importante per l\'utente');
      
      // Modal di conferma personalizzata
      const confirmed = await this.modalService.confirm({
        title: 'Conferma eliminazione',
        message: 'Sei sicuro di voler eliminare tutti gli elementi selezionati?',
        icon: 'alert-triangle',
        iconColor: 'danger',
        confirmText: 'Elimina tutto',
        cancelText: 'Annulla',
        confirmType: 'danger'
      });
      
      if (confirmed) {
        await this.modalService.success('Elementi eliminati con successo');
      }
      
      // Modal prompt
      const userInput = await this.modalService.prompt({
        title: 'Inserisci nome progetto',
        message: 'Inserisci il nome del nuovo progetto:',
        placeholder: 'Nome progetto',
        required: true,
        validate: (value) => {
          if (value.length < 3) {
            return 'Il nome deve essere di almeno 3 caratteri';
          }
          return true;
        }
      });
      
      if (userInput) {
        await this.modalService.success(`Progetto "${userInput}" creato con successo!`);
      }
    } catch (error) {
      console.log('Sequenza modal interrotta');
    }
  }

  // ==================== ESEMPI AGGIUNTIVI SPECIFICI ====================

  async openAdvancedConfirmModal(): Promise<void> {
    try {
      const confirmed = await this.modalService.confirm({
        title: 'Operazione Critica',
        message: 'Questa operazione eliminerà definitivamente tutti i dati del server di produzione. L\'azione non può essere annullata.',
        icon: 'alert-triangle',
        iconColor: 'danger',
        confirmText: 'ELIMINA DEFINITIVAMENTE',
        cancelText: 'Annulla',
        confirmType: 'danger',
        size: 'md'
      });

      if (confirmed) {
        await this.modalService.success('Operazione critica completata');
      }
    } catch (error) {
      console.log('Operazione annullata');
    }
  }

  async openMultiStepWizard(): Promise<void> {
    // Simula un wizard multi-step
    try {
      // Step 1: Informazioni base
      await this.modalService.info('Wizard Step 1: Informazioni di base raccolte');
      
      // Step 2: Configurazione
      const configChoice = await this.modalService.confirm({
        title: 'Wizard Step 2',
        message: 'Vuoi utilizzare la configurazione avanzata?',
        confirmText: 'Configurazione Avanzata',
        cancelText: 'Configurazione Standard'
      });
      
      // Step 3: Conferma finale
      const finalConfirm = await this.modalService.confirm({
        title: 'Wizard Step 3',
        message: `Procedo con la configurazione ${configChoice ? 'avanzata' : 'standard'}?`,
        confirmText: 'Completa Wizard',
        cancelText: 'Torna Indietro'
      });
      
      if (finalConfirm) {
        await this.modalService.success('Wizard completato con successo!');
      }
    } catch (error) {
      console.log('Wizard interrotto');
    }
  }

  async openFormValidationExample(): Promise<void> {
    try {
      const email = await this.modalService.prompt({
        title: 'Validazione Email',
        message: 'Inserisci il tuo indirizzo email:',
        inputType: 'email',
        placeholder: 'nome@esempio.com',
        required: true,
        validate: (value) => {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(value)) {
            return 'Inserisci un indirizzo email valido';
          }
          return true;
        }
      });
      
      if (email) {
        await this.modalService.success(`Email "${email}" validata con successo!`);
      }
    } catch (error) {
      console.log('Validazione email annullata');
    }
  }

  async openNestedModalExample(): Promise<void> {
    try {
      await this.modalService.info('Questo è il primo modal');
      
      const proceed = await this.modalService.confirm({
        title: 'Modal Annidati',
        message: 'Vuoi aprire un secondo modal?',
        confirmText: 'Apri Secondo Modal',
        cancelText: 'Chiudi'
      });
      
      if (proceed) {
        await this.modalService.warning('Questo è il secondo modal annidato');
        
        const final = await this.modalService.confirm({
          title: 'Ultimo Modal',
          message: 'Hai navigato attraverso modal annidati!',
          confirmText: 'Completa',
          cancelText: 'Indietro'
        });
        
        if (final) {
          await this.modalService.success('Navigazione modal completata!');
        }
      }
    } catch (error) {
      console.log('Navigazione modal interrotta');
    }
  }
}