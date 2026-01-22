// src/app/services/pwa.service.ts
import { Injectable, ApplicationRef } from '@angular/core';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { BehaviorSubject, fromEvent, merge, of } from 'rxjs';
import { filter, switchMap, first, tap, map } from 'rxjs/operators';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

@Injectable({
  providedIn: 'root'
})
export class PWAService {
  private promptEvent: BeforeInstallPromptEvent | null = null;
  private isOnlineSubject = new BehaviorSubject<boolean>(navigator.onLine);
  private installPromptSubject = new BehaviorSubject<boolean>(false);
  private updateAvailableSubject = new BehaviorSubject<boolean>(false);

  // Observables pubblici
  public isOnline$ = this.isOnlineSubject.asObservable();
  public canInstall$ = this.installPromptSubject.asObservable();
  public updateAvailable$ = this.updateAvailableSubject.asObservable();

  constructor(
    private swUpdate: SwUpdate,
    private appRef: ApplicationRef
  ) {
    this.initializeNetworkStatus();
    this.initializeInstallPrompt();
    this.initializeUpdateCheck();
  }

  // === GESTIONE NETWORK STATUS ===
  private initializeNetworkStatus(): void {
    // Ascolta i cambiamenti di connessione
    merge(
      fromEvent(window, 'online').pipe(map(() => true)),
      fromEvent(window, 'offline').pipe(map(() => false))
    ).subscribe(status => {
      console.log(`[PWA] Network status changed: ${status ? 'Online' : 'Offline'}`);
      this.isOnlineSubject.next(status);
      
      if (status) {
        this.handleBackOnline();
      } else {
        this.handleGoOffline();
      }
    });
  }

  private handleBackOnline(): void {
    console.log('[PWA] Back online - triggering sync');
    this.showNotification(
      'Connessione ripristinata',
      'I tuoi dati saranno sincronizzati',
      'success'
    );
    
    // Trigger background sync se disponibile
    if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
      navigator.serviceWorker.ready.then((registration: any) => {
        return registration.sync.register('sync-pending-data');
      }).catch(err => console.log('[PWA] Background sync failed:', err));
    }
  }

  private handleGoOffline(): void {
    console.log('[PWA] Gone offline');
    this.showNotification(
      'Modalità offline',
      'Alcune funzionalità potrebbero essere limitate',
      'warning'
    );
  }

  // === GESTIONE INSTALLAZIONE APP ===
  private initializeInstallPrompt(): void {
    window.addEventListener('beforeinstallprompt', (e) => {
      console.log('[PWA] Install prompt available');
      e.preventDefault();
      this.promptEvent = e as BeforeInstallPromptEvent;
      this.installPromptSubject.next(true);
    });

    // Ascolta se l'app è stata installata
    window.addEventListener('appinstalled', (e) => {
      console.log('[PWA] App was installed');
      this.promptEvent = null;
      this.installPromptSubject.next(false);
      this.showNotification(
        'App installata!',
        'SM Momsy è ora disponibile nella tua home screen',
        'success'
      );
    });
  }

  public async installApp(): Promise<boolean> {
    if (!this.promptEvent) {
      console.log('[PWA] No install prompt available');
      return false;
    }

    try {
      await this.promptEvent.prompt();
      const choiceResult = await this.promptEvent.userChoice;
      
      if (choiceResult.outcome === 'accepted') {
        console.log('[PWA] User accepted the install prompt');
        return true;
      } else {
        console.log('[PWA] User dismissed the install prompt');
        return false;
      }
    } catch (error) {
      console.error('[PWA] Install prompt failed:', error);
      return false;
    } finally {
      this.promptEvent = null;
      this.installPromptSubject.next(false);
    }
  }

  // === GESTIONE AGGIORNAMENTI ===
  private initializeUpdateCheck(): void {
    if (!this.swUpdate.isEnabled) {
      console.log('[PWA] Service Worker updates disabled');
      return;
    }

    // Controlla aggiornamenti quando l'app diventa stabile
    this.appRef.isStable.pipe(
      first(isStable => isStable),
      switchMap(() => this.swUpdate.checkForUpdate())
    ).subscribe(hasUpdate => {
      if (hasUpdate) {
        console.log('[PWA] Update check completed, update found');
      }
    });

    // Ascolta quando un nuovo aggiornamento è pronto
    this.swUpdate.versionUpdates.pipe(
      filter((evt: any): evt is VersionReadyEvent => evt.type === 'VERSION_READY')
    ).subscribe((evt: any) => {
      console.log('[PWA] New version available:', evt.latestVersion);
      this.updateAvailableSubject.next(true);
      
      this.showUpdateNotification();
    });

    // Controlla periodicamente gli aggiornamenti (ogni 6 ore)
    setInterval(() => {
      if (this.isOnlineSubject.value) {
        this.swUpdate.checkForUpdate();
      }
    }, 6 * 60 * 60 * 1000);
  }

  public async activateUpdate(): Promise<boolean> {
    if (!this.swUpdate.isEnabled) {
      return false;
    }

    try {
      await this.swUpdate.activateUpdate();
      this.updateAvailableSubject.next(false);
      
      // Ricarica la pagina per applicare l'aggiornamento
      setTimeout(() => {
        window.location.reload();
      }, 1000);
      
      return true;
    } catch (error) {
      console.error('[PWA] Failed to activate update:', error);
      return false;
    }
  }

  private showUpdateNotification(): void {
    // In una vera implementazione useresti un toast o dialog service
    const shouldUpdate = confirm(
      'Una nuova versione dell\'app è disponibile. Vuoi aggiornarla ora?'
    );
    
    if (shouldUpdate) {
      this.activateUpdate();
    }
  }

  // === PUSH NOTIFICATIONS ===
  public async requestNotificationPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
      console.log('[PWA] Notifications not supported');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission === 'denied') {
      console.log('[PWA] Notification permission denied');
      return false;
    }

    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  public async subscribeToPushNotifications(): Promise<PushSubscription | null> {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      console.log('[PWA] Push messaging not supported');
      return null;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      
      // Controlla se già iscritto
      const existingSubscription = await registration.pushManager.getSubscription();
      if (existingSubscription) {
        return existingSubscription;
      }

      // Crea nuova iscrizione
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlB64ToUint8Array(
          'YOUR_VAPID_PUBLIC_KEY_HERE' // Sostituisci con la tua chiave VAPID
        ) as any
      });

      console.log('[PWA] Push subscription created:', subscription);
      
      // Invia la subscription al server
      await this.sendSubscriptionToServer(subscription);
      
      return subscription;
    } catch (error) {
      console.error('[PWA] Failed to subscribe to push notifications:', error);
      return null;
    }
  }

  private async sendSubscriptionToServer(subscription: PushSubscription): Promise<void> {
    // In una vera implementazione invieresti la subscription al tuo backend
    try {
      const response = await fetch('/api/push-subscription', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subscription,
          userAgent: navigator.userAgent,
          timestamp: Date.now()
        })
      });

      if (!response.ok) {
        throw new Error('Failed to save subscription');
      }

      console.log('[PWA] Subscription saved to server');
    } catch (error) {
      console.error('[PWA] Failed to save subscription:', error);
    }
  }

  // === UTILITY METHODS ===
  private urlB64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/\-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  private showNotification(title: string, body: string, type: 'success' | 'warning' | 'info' = 'info'): void {
    // In una vera implementazione useresti un toast service
    console.log(`[PWA] ${type.toUpperCase()}: ${title} - ${body}`);
    
    // Fallback con notifica browser se permessa
    if (Notification.permission === 'granted') {
      new Notification(title, {
        body,
        icon: '/assets/icons/icon-192x192.png',
        badge: '/assets/icons/badge-72x72.png',
        tag: `pwa-${type}`
      });
    }
  }

  // === INFORMAZIONI PWA ===
  public isPWAStandalone(): boolean {
    return window.matchMedia('(display-mode: standalone)').matches ||
           (window.navigator as any).standalone === true;
  }

  public getPWADisplayMode(): string {
    if (window.matchMedia('(display-mode: standalone)').matches) return 'standalone';
    if (window.matchMedia('(display-mode: fullscreen)').matches) return 'fullscreen';
    if (window.matchMedia('(display-mode: minimal-ui)').matches) return 'minimal-ui';
    return 'browser';
  }

  public isInstalled(): boolean {
    return this.isPWAStandalone();
  }

  // === GESTIONE CACHE MANUALE ===
  public async clearCache(): Promise<boolean> {
    if (!('serviceWorker' in navigator)) {
      return false;
    }

    try {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames.map(cacheName => caches.delete(cacheName))
      );
      
      console.log('[PWA] All caches cleared');
      return true;
    } catch (error) {
      console.error('[PWA] Failed to clear cache:', error);
      return false;
    }
  }

  public async getCacheSize(): Promise<number> {
    if (!('storage' in navigator)) {
      return 0;
    }

    try {
      const estimate = await navigator.storage.estimate();
      return estimate.usage || 0;
    } catch (error) {
      console.error('[PWA] Failed to get cache size:', error);
      return 0;
    }
  }

  // === ANALYTICS E DIAGNOSTICI ===
  public getConnectionInfo(): any {
    const connection = (navigator as any).connection || 
                      (navigator as any).mozConnection || 
                      (navigator as any).webkitConnection;

    if (!connection) {
      return null;
    }

    return {
      effectiveType: connection.effectiveType,
      downlink: connection.downlink,
      rtt: connection.rtt,
      saveData: connection.saveData
    };
  }

  public async getServiceWorkerStatus(): Promise<any> {
    if (!('serviceWorker' in navigator)) {
      return { supported: false };
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      return {
        supported: true,
        active: !!registration.active,
        waiting: !!registration.waiting,
        installing: !!registration.installing,
        scope: registration.scope,
        updateViaCache: registration.updateViaCache
      };
    } catch (error: any) {
      return {
        supported: true,
        error: error.message
      };
    }
  }
}