// src/app/components/shared/notification-panel/notification-panel.component.ts

import { Component, OnInit, OnDestroy, inject, HostListener, ElementRef, ViewChild, ViewContainerRef, ComponentRef, Renderer2 } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { BottomSheetComponent } from '../modal/bottom-sheet.component';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'danger' | 'primary';
  icon: string;
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  isAlert: boolean;
  action?: { text: string; callback: () => void; };
  metadata?: {
    orderId?: string;
    containerNumber?: string;
    invoiceId?: string;
    [key: string]: any;
  };
}

interface TouchState {
  startX: number;
  startY: number;
  startTime: number;
  currentX?: number;
  currentY?: number;
  notificationId: string;
}
interface SwipeState {
  isDragging: boolean;
  startY: number;
  currentY: number;
  velocity: number;
  lastTime: number;
}


@Component({
  selector: 'app-notification-panel',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  templateUrl: './notification-panel.component.html',
  styleUrls: ['./notification-panel.component.scss']
})
export class NotificationPanelComponent implements OnInit, OnDestroy {
  @ViewChild('notificationList') notificationList!: ElementRef;
  @ViewChild('bottomSheetContainer', { read: ViewContainerRef }) bottomSheetContainer!: ViewContainerRef;

  private destroy$ = new Subject<void>();
  private renderer = inject(Renderer2);

  // State
  isVisible = false;
  activeTab = 'all';

  // Touch/swipe state (long-press logic removed)
  private touchState: TouchState | null = null;
  private swipeThreshold = 80; // pixels

  // Panel swipe state (per slide up/down)
  private panelSwipeState: SwipeState = { isDragging: false, startY: 0, currentY: 0, velocity: 0, lastTime: 0 };

  // UI state for interactions (long-press property removed)
  swipingNotificationId: string | null = null;
  longPressNotificationId: string | null = null; // Kept for template compatibility, but logic is removed.

  // Mock data
  notifications: Notification[] = [
    { id: '1', type: 'info', icon: 'package', title: 'New Order Created', message: 'Order #ORD-2024-001 created for customer Mario Rossi', timestamp: new Date(Date.now() - 10 * 60 * 1000), read: false, isAlert: false, metadata: { orderId: 'ORD-2024-001', customerName: 'Mario Rossi' } },
    { id: '2', type: 'warning', icon: 'alert-triangle', title: 'Delayed Container', message: 'Container MSKU-123456 expected delay of 2 days', timestamp: new Date(Date.now() - 45 * 60 * 1000), read: false, isAlert: true, metadata: { containerNumber: 'MSKU-123456' } },
    { id: '3', type: 'success', icon: 'check-circle', title: 'Payment Received', message: 'Payment of €15,000 received for invoice #INV-2024-001', timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000), read: true, isAlert: false, metadata: { amount: 15000, invoiceId: 'INV-2024-001' } },
    { id: '4', type: 'danger', icon: 'alert-circle', title: 'System Issue', message: 'Connection error with the container tracking system', timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000), read: true, isAlert: true },
    { id: '5', type: 'primary', icon: 'truck', title: 'Shipment Departed', message: 'Container TGHU-789012 departed from the port of Genoa', timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), read: true, isAlert: false, metadata: { containerNumber: 'TGHU-789012', port: 'Genoa' } }
  ];

  tabs = [
    { id: 'all', label: 'All', count: 0 },
    { id: 'unread', label: 'Unread', count: 0 },
    { id: 'alerts', label: 'Alerts', count: 0 }
  ];

  constructor(private sanitizer: DomSanitizer) {}

  ngOnInit(): void {
    this.updateTabCounts();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
  
  @HostListener('document:keydown.escape', ['$event']) onEscapeKey(event: KeyboardEvent): void {
    if (this.isVisible) {
      this.close();
    }
  }

  @HostListener('touchstart', ['$event']) onPanelTouchStart(event: TouchEvent): void {
    if (!this.isVisible) return;
    const touch = event.touches[0];
    this.panelSwipeState = { isDragging: true, startY: touch.clientY, currentY: touch.clientY, velocity: 0, lastTime: Date.now() };
  }

  @HostListener('touchmove', ['$event']) onPanelTouchMove(event: TouchEvent): void {
    if (!this.panelSwipeState.isDragging || !this.isVisible) return;
    const touch = event.touches[0];
    const currentTime = Date.now();
    const deltaY = touch.clientY - this.panelSwipeState.currentY;
    const deltaTime = currentTime - this.panelSwipeState.lastTime;
    this.panelSwipeState.currentY = touch.clientY;
    this.panelSwipeState.velocity = deltaTime > 0 ? deltaY / deltaTime : 0;
    this.panelSwipeState.lastTime = currentTime;
    const swipeDistance = touch.clientY - this.panelSwipeState.startY;
    if (swipeDistance > 0 && this.isAtTopOfList()) {
      const resistance = Math.min(swipeDistance / 3, 100);
      const panel = document.querySelector('.notifications-panel') as HTMLElement;
      if (panel) {
        panel.style.transform = `translateX(0) translateY(${resistance}px)`;
        panel.style.transition = 'none';
      }
    }
  }

  @HostListener('touchend', ['$event']) onPanelTouchEnd(event: TouchEvent): void {
    if (!this.panelSwipeState.isDragging || !this.isVisible) return;
    const swipeDistance = this.panelSwipeState.currentY - this.panelSwipeState.startY;
    const velocity = this.panelSwipeState.velocity;
    const panel = document.querySelector('.notifications-panel') as HTMLElement;
    if (panel) {
      panel.style.transform = '';
      panel.style.transition = '';
    }
    if ((velocity > 0.5 && swipeDistance > 50) || swipeDistance > 150) {
      this.close();
    }
    this.panelSwipeState.isDragging = false;
  }
  
  private isAtTopOfList(): boolean {
    if (!this.notificationList?.nativeElement) return true;
    return this.notificationList.nativeElement.scrollTop <= 10;
  }

  open(): void {
    this.isVisible = true;
    document.body.classList.add('notification-panel-open');
    setTimeout(() => {
      const panel = document.querySelector('.notifications-panel');
      if (panel) {
        panel.classList.add('slide-up-enter');
      }
    }, 10);
  }

  close(): void {
    const panel = document.querySelector('.notifications-panel');
    if (panel) {
      panel.classList.add('slide-down-exit');
      setTimeout(() => {
        this.isVisible = false;
        this.resetInteractionState();
        document.body.classList.remove('notification-panel-open');
        panel.classList.remove('slide-up-enter', 'slide-down-exit');
      }, 300);
    } else {
      this.isVisible = false;
      this.resetInteractionState();
      document.body.classList.remove('notification-panel-open');
    }
  }

  toggle(): void {
    if (this.isVisible) {
      this.close();
    } else {
      this.open();
    }
  }

  setActiveTab(tabId: string): void {
    this.activeTab = tabId;
    this.resetInteractionState();
  }

  onTouchStart(event: TouchEvent, notificationId: string): void {
    event.stopPropagation();
    const touch = event.touches[0];
    this.touchState = { startX: touch.clientX, startY: touch.clientY, startTime: Date.now(), notificationId };
  }

  onTouchMove(event: TouchEvent): void {
    if (!this.touchState || !event.touches[0]) return;
    const touch = event.touches[0];
    const deltaX = touch.clientX - this.touchState.startX;
    const deltaY = Math.abs(touch.clientY - this.touchState.startY);
    this.touchState.currentX = touch.clientX;
    this.touchState.currentY = touch.clientY;

    if (Math.abs(deltaX) > deltaY && Math.abs(deltaX) > 10) {
      event.preventDefault();
      event.stopPropagation();
      if (deltaX > this.swipeThreshold) {
        this.swipingNotificationId = this.touchState.notificationId;
      } else {
        this.swipingNotificationId = null;
      }
    }
  }

  onTouchEnd(event: TouchEvent): void {
    if (!this.touchState) return;
    const deltaX = event.changedTouches[0].clientX - this.touchState.startX;
    const touchDuration = Date.now() - this.touchState.startTime;

    if (deltaX > this.swipeThreshold * 1.5) {
      this.deleteNotificationWithAnimation(this.touchState.notificationId);
    } else if (touchDuration < 200 && Math.abs(deltaX) < 20) {
      const notification = this.notifications.find(n => n.id === this.touchState!.notificationId);
      if (notification) {
        this.showNotificationBottomSheet(notification);
      }
    }
    this.resetInteractionState();
  }

  private resetInteractionState(): void {
    this.touchState = null;
    this.swipingNotificationId = null;
    this.longPressNotificationId = null; // Resetting this just in case
  }

  deleteNotificationWithAnimation(notificationId: string): void {
    const notificationElement = document.querySelector(`[data-notification-id="${notificationId}"]`);
    if (notificationElement) {
      notificationElement.classList.add('deleting');
      setTimeout(() => {
        this.deleteNotification(notificationId);
      }, 300);
    } else {
      this.deleteNotification(notificationId);
    }
  }

  deleteNotification(notificationId: string): void {
    this.notifications = this.notifications.filter(n => n.id !== notificationId);
    this.updateTabCounts();
    this.resetInteractionState();
  }

  markAsRead(notificationId: string): void {
    const notification = this.notifications.find(n => n.id === notificationId);
    if (notification) {
      notification.read = true;
      this.updateTabCounts();
    }
  }
  
  private showNotificationBottomSheet(notification: Notification): void {
    if (!this.bottomSheetContainer) return;
    if (!notification.read) {
      this.markAsRead(notification.id);
    }

    this.bottomSheetContainer.clear();
    const bottomSheetRef = this.bottomSheetContainer.createComponent(BottomSheetComponent);
    const bottomSheet = bottomSheetRef.instance;

    bottomSheet.cssClass = 'notification-bottom-sheet';
    bottomSheet.sheetId = `notification-${notification.id}`;
    bottomSheet.showHeader = true;
    bottomSheet.title = notification.title;
    bottomSheet.showFooter = true;
    bottomSheet.backdrop = true;
    bottomSheet.keyboard = true;

    bottomSheet.htmlContent = this.generateNotificationDetailsHtml(notification);

    const buttons = [];
    
    if (notification.metadata) {
      const actionButton = this.getDefaultActionButton(notification);
      if (actionButton) {
        buttons.push(actionButton);
      }
    }
    
    if (notification.action) {
        buttons.push({ text: notification.action.text, type: 'primary', icon: 'external-link', onClick: () => { notification.action!.callback(); bottomSheet.close(); } });
    }

    buttons.push({ text: 'Elimina', type: 'danger', isOutline: true, icon: 'trash-2', onClick: () => { this.deleteNotificationWithAnimation(notification.id); bottomSheet.close(); } });

    bottomSheet.buttons = buttons;

    bottomSheet.open();
    const closeSub = bottomSheet.closed.subscribe(() => {
        bottomSheetRef.destroy();
        closeSub.unsubscribe();
        dismissSub.unsubscribe();
    });
    const dismissSub = bottomSheet.dismissed.subscribe(() => {
        bottomSheetRef.destroy();
        closeSub.unsubscribe();
        dismissSub.unsubscribe();
    });
  }

  private generateNotificationDetailsHtml(notification: Notification): string {
    const formattedDate = new Intl.DateTimeFormat('it-IT', { dateStyle: 'full', timeStyle: 'short' }).format(notification.timestamp);

    let metadataHtml = '';
    if (notification.metadata && Object.keys(notification.metadata).length > 0) {
        metadataHtml += `<div class="notification-details__divider"></div><h4 class="notification-details__subtitle">Dettagli</h4><ul class="notification-details__metadata-list">`;
        for (const key in notification.metadata) {
            const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
            const value = notification.metadata[key];
            metadataHtml += `<li><span class="label">${label}</span><span class="value">${value}</span></li>`;
        }
        metadataHtml += `</ul>`;
    }

    // This structure mimics the app-alert component for visual consistency
    return `
      <div class="notification-details">
        <div class="notification-details__meta">
          <span class="type-label type-label--${notification.type}">${this.getTypeLabel(notification.type)}</span>
          <span class="timestamp">${formattedDate}</span>
        </div>
        
        <div class="alert alert--light alert--${notification.type}">
            <div class="alert__icon">
                <i-feather name="${notification.icon}"></i-feather>
            </div>
            <div class="alert__content">
                <div class="alert__body">
                    <p>${notification.message}</p>
                </div>
            </div>
        </div>

        ${metadataHtml}
      </div>`;
  }
  
  private getDefaultActionButton(notification: Notification): any {
    if (notification.metadata?.orderId) {
      return { text: 'Visualizza Ordine', type: 'primary', icon: 'eye', onClick: () => console.log('Navigate to order:', notification.metadata?.orderId) };
    }
    if (notification.metadata?.containerNumber) {
      return { text: 'Traccia Container', type: 'primary', icon: 'map-pin', onClick: () => console.log('Track container:', notification.metadata?.containerNumber) };
    }
    if (notification.metadata?.invoiceId) {
      return { text: 'Visualizza Fattura', type: 'primary', icon: 'file-text', onClick: () => console.log('View invoice:', notification.metadata?.invoiceId) };
    }
    return null;
  }
  
  private getTypeLabel(type: string): string {
      const labels: { [key: string]: string } = { info: 'Informazione', success: 'Successo', warning: 'Avviso', danger: 'Errore', primary: 'Sistema' };
      return labels[type] || type;
  }

  onNotificationClick(notification: Notification): void {
    if (this.swipingNotificationId) { return; }
    this.showNotificationBottomSheet(notification);
  }

  viewAllNotifications(): void {
    console.log('Viewing all notifications');
    this.close();
  }

  get filteredNotifications(): Notification[] {
    switch (this.activeTab) {
      case 'unread': return this.notifications.filter(n => !n.read);
      case 'alerts': return this.notifications.filter(n => n.isAlert);
      default: return this.notifications;
    }
  }

  private updateTabCounts(): void {
    this.tabs[0].count = this.notifications.length;
    this.tabs[1].count = this.notifications.filter(n => !n.read).length;
    this.tabs[2].count = this.notifications.filter(n => n.isAlert).length;
  }

  getEmptyStateMessage(): string {
    switch (this.activeTab) {
      case 'unread': return 'Tutte le notifiche sono state lette';
      case 'alerts': return 'Nessun avviso al momento';
      default: return 'Non ci sono notifiche';
    }
  }

  formatTime(timestamp: Date): string {
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (minutes < 1) return 'Ora';
    if (minutes < 60) return `${minutes} minut${minutes === 1 ? 'o' : 'i'} fa`;
    if (hours < 24) return `${hours} or${hours === 1 ? 'a' : 'e'} fa`;
    if (days === 1) return 'Ieri';
    if (days < 30) return `${days} giorni fa`;
    return timestamp.toLocaleDateString('it-IT');
  }

  trackByTab(index: number, tab: any): string { return tab.id; }
  trackByNotification(index: number, notification: Notification): string { return notification.id; }
}