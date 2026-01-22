// src/app/components/pwa-prompt/pwa-prompt.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';
import { PWAService } from '../../services/pwa.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-pwa-prompt',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  template: `
    <!-- Install Prompt -->
    <div *ngIf="showInstallPrompt" class="pwa-prompt pwa-prompt--install" [@slideInUp]>
      <div class="pwa-prompt__content">
        <div class="pwa-prompt__icon">
          <i-feather name="smartphone"></i-feather>
        </div>
        <div class="pwa-prompt__text">
          <h3 class="pwa-prompt__title">Installa SM Momsy</h3>
          <p class="pwa-prompt__description">
            Ottieni accesso rapido e funzionalità offline installando l'app sulla tua home screen
          </p>
        </div>
      </div>
      <div class="pwa-prompt__actions">
        <button class="btn btn-secondary btn-sm" (click)="dismissInstall()">
          Più tardi
        </button>
        <button class="btn btn-primary btn-sm" (click)="installApp()" [disabled]="isInstalling">
          <span *ngIf="isInstalling" class="btn-spinner"></span>
          <span>{{ isInstalling ? 'Installando...' : 'Installa' }}</span>
        </button>
      </div>
      <button class="pwa-prompt__close" (click)="dismissInstall()" title="Chiudi">
        <i-feather name="x"></i-feather>
      </button>
    </div>

    <!-- Update Available Prompt -->
    <div *ngIf="showUpdatePrompt" class="pwa-prompt pwa-prompt--update" [@slideInUp]>
      <div class="pwa-prompt__content">
        <div class="pwa-prompt__icon pwa-prompt__icon--update">
          <i-feather name="download-cloud"></i-feather>
        </div>
        <div class="pwa-prompt__text">
          <h3 class="pwa-prompt__title">Aggiornamento disponibile</h3>
          <p class="pwa-prompt__description">
            Una nuova versione dell'app è pronta. Aggiorna per le ultime funzionalità e correzioni
          </p>
        </div>
      </div>
      <div class="pwa-prompt__actions">
        <button class="btn btn-secondary btn-sm" (click)="dismissUpdate()">
          Più tardi
        </button>
        <button class="btn btn-primary btn-sm" (click)="updateApp()" [disabled]="isUpdating">
          <span *ngIf="isUpdating" class="btn-spinner"></span>
          <span>{{ isUpdating ? 'Aggiornando...' : 'Aggiorna ora' }}</span>
        </button>
      </div>
      <button class="pwa-prompt__close" (click)="dismissUpdate()" title="Chiudi">
        <i-feather name="x"></i-feather>
      </button>
    </div>

    <!-- Offline Banner -->
    <div *ngIf="!isOnline" class="pwa-banner pwa-banner--offline" [@slideDown]>
      <div class="pwa-banner__icon">
        <i-feather name="wifi-off"></i-feather>
      </div>
      <div class="pwa-banner__text">
        <strong>Modalità offline</strong> - Alcune funzionalità potrebbero essere limitate
      </div>
    </div>

    <!-- Back Online Banner -->
    <div *ngIf="isOnline && justBackOnline" class="pwa-banner pwa-banner--online" [@slideDown]>
      <div class="pwa-banner__icon">
        <i-feather name="wifi"></i-feather>
      </div>
      <div class="pwa-banner__text">
        <strong>Connessione ripristinata</strong> - Sincronizzazione in corso...
      </div>
    </div>
  `,
  styles: [`
    :host {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 9999;
      pointer-events: none;
    }

    .pwa-prompt {
      background: white;
      border-radius: 0 0 12px 12px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
      border: 1px solid #e2e8f0;
      border-top: none;
      padding: 16px 20px;
      margin: 0 16px;
      max-width: 480px;
      margin-left: auto;
      margin-right: auto;
      pointer-events: auto;
      position: relative;

      &--install {
        background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
        color: white;
        border-color: #1d4ed8;
        
        .pwa-prompt__title,
        .pwa-prompt__description {
          color: white;
        }
      }

      &--update {
        background: linear-gradient(135deg, #059669 0%, #047857 100%);
        color: white;
        border-color: #047857;
        
        .pwa-prompt__title,
        .pwa-prompt__description {
          color: white;
        }
      }

      &__content {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        margin-bottom: 16px;
      }

      &__icon {
        width: 40px;
        height: 40px;
        background: rgba(255, 255, 255, 0.2);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;

        &--update {
          background: rgba(255, 255, 255, 0.2);
        }

        i-feather {
          width: 20px;
          height: 20px;
        }
      }

      &__text {
        flex: 1;
      }

      &__title {
        font-size: 16px;
        font-weight: 600;
        margin: 0 0 4px 0;
        line-height: 1.3;
      }

      &__description {
        font-size: 14px;
        margin: 0;
        opacity: 0.9;
        line-height: 1.4;
      }

      &__actions {
        display: flex;
        gap: 8px;
        justify-content: flex-end;
      }

      &__close {
        position: absolute;
        top: 8px;
        right: 8px;
        background: rgba(255, 255, 255, 0.2);
        border: none;
        border-radius: 50%;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: background 0.2s;

        &:hover {
          background: rgba(255, 255, 255, 0.3);
        }

        i-feather {
          width: 14px;
          height: 14px;
        }
      }
    }

    .pwa-banner {
      background: #1f2937;
      color: white;
      padding: 12px 20px;
      margin: 0 16px;
      border-radius: 0 0 8px 8px;
      display: flex;
      align-items: center;
      gap: 12px;
      pointer-events: auto;
      max-width: 480px;
      margin-left: auto;
      margin-right: auto;

      &--offline {
        background: #dc2626;
      }

      &--online {
        background: #059669;
      }

      &__icon {
        i-feather {
          width: 18px;
          height: 18px;
        }
      }

      &__text {
        font-size: 14px;
        flex: 1;
      }
    }

    @media (max-width: 640px) {
      .pwa-prompt,
      .pwa-banner {
        margin: 0 8px;
      }

      .pwa-prompt {
        &__content {
          margin-bottom: 12px;
        }

        &__actions {
          flex-direction: column-reverse;

          .btn {
            width: 100%;
          }
        }
      }
    }

    /* Animazioni */
    @keyframes slideInUp {
      from {
        transform: translateY(-100%);
        opacity: 0;
      }
      to {
        transform: translateY(0);
        opacity: 1;
      }
    }

    @keyframes slideDown {
      from {
        transform: translateY(-100%);
        opacity: 0;
      }
      to {
        transform: translateY(0);
        opacity: 1;
      }
    }

    .pwa-prompt,
    .pwa-banner {
      animation: slideInUp 0.3s ease-out;
    }
  `],
  animations: [] // Le animazioni sono gestite via CSS
})
export class PWAPromptComponent implements OnInit, OnDestroy {
  showInstallPrompt = false;
  showUpdatePrompt = false;
  isOnline = true;
  justBackOnline = false;
  isInstalling = false;
  isUpdating = false;

  private destroy$ = new Subject<void>();
  private onlineTimeout?: number;

  constructor(private pwaService: PWAService) {}

  ngOnInit(): void {
    // Ascolta lo stato di installazione
    this.pwaService.canInstall$
      .pipe(takeUntil(this.destroy$))
      .subscribe(canInstall => {
        this.showInstallPrompt = canInstall && !this.isDismissedInstall();
      });

    // Ascolta gli aggiornamenti disponibili
    this.pwaService.updateAvailable$
      .pipe(takeUntil(this.destroy$))
      .subscribe(updateAvailable => {
        this.showUpdatePrompt = updateAvailable && !this.isDismissedUpdate();
      });

    // Ascolta lo stato della connessione
    this.pwaService.isOnline$
      .pipe(takeUntil(this.destroy$))
      .subscribe(isOnline => {
        const wasOffline = !this.isOnline;
        this.isOnline = isOnline;

        if (wasOffline && isOnline) {
          this.justBackOnline = true;
          // Nascondi il banner "back online" dopo 3 secondi
          this.onlineTimeout = window.setTimeout(() => {
            this.justBackOnline = false;
          }, 3000);
        } else {
          this.justBackOnline = false;
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    
    if (this.onlineTimeout) {
      clearTimeout(this.onlineTimeout);
    }
  }

  async installApp(): Promise<void> {
    if (this.isInstalling) return;

    this.isInstalling = true;
    try {
      const installed = await this.pwaService.installApp();
      if (installed) {
        this.showInstallPrompt = false;
        this.setDismissedInstall();
      }
    } finally {
      this.isInstalling = false;
    }
  }

  dismissInstall(): void {
    this.showInstallPrompt = false;
    this.setDismissedInstall();
  }

  async updateApp(): Promise<void> {
    if (this.isUpdating) return;

    this.isUpdating = true;
    try {
      const updated = await this.pwaService.activateUpdate();
      if (updated) {
        this.showUpdatePrompt = false;
        this.setDismissedUpdate();
      }
    } finally {
      this.isUpdating = false;
    }
  }

  dismissUpdate(): void {
    this.showUpdatePrompt = false;
    this.setDismissedUpdate();
  }

  // Gestione dismissal nel localStorage
  private isDismissedInstall(): boolean {
    const dismissed = localStorage.getItem('pwa-install-dismissed');
    if (!dismissed) return false;
    
    const dismissedTime = parseInt(dismissed);
    const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);
    
    return dismissedTime > oneDayAgo;
  }

  private setDismissedInstall(): void {
    localStorage.setItem('pwa-install-dismissed', Date.now().toString());
  }

  private isDismissedUpdate(): boolean {
    const dismissed = localStorage.getItem('pwa-update-dismissed');
    if (!dismissed) return false;
    
    const dismissedTime = parseInt(dismissed);
    const oneHourAgo = Date.now() - (60 * 60 * 1000);
    
    return dismissedTime > oneHourAgo;
  }

  private setDismissedUpdate(): void {
    localStorage.setItem('pwa-update-dismissed', Date.now().toString());
  }
}