// src/app/services/notification.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'danger' | 'primary';
  icon: string;
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  isAlert: boolean;
  category?: string;
  userId?: string;
  action?: {
    text: string;
    callback: () => void;
  };
  metadata?: Record<string, any>;
}

export interface NotificationPreferences {
  enablePush: boolean;
  enableEmail: boolean;
  enableInApp: boolean;
  categories: {
    [key: string]: {
      enabled: boolean;
      push: boolean;
      email: boolean;
    };
  };
  quietHours: {
    enabled: boolean;
    start: string;
    end: string;
  };
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private notificationsSubject = new BehaviorSubject<Notification[]>([]);
  private preferencesSubject = new BehaviorSubject<NotificationPreferences>(this.getDefaultPreferences());
  
  public notifications$ = this.notificationsSubject.asObservable();
  public preferences$ = this.preferencesSubject.asObservable();

  constructor() {
    this.loadNotificationsFromStorage();
    this.loadPreferencesFromStorage();
  }

  // Main notification methods
  add(notification: Omit<Notification, 'id' | 'timestamp'>): string {
    const id = this.generateId();
    const newNotification: Notification = {
      id,
      timestamp: new Date(),
      ...notification
    };

    const currentNotifications = this.notificationsSubject.value;
    const updatedNotifications = [newNotification, ...currentNotifications];
    
    this.notificationsSubject.next(updatedNotifications);
    this.saveNotificationsToStorage();
    
    // Trigger browser notification if enabled and permitted
    this.triggerBrowserNotification(newNotification);
    
    return id;
  }

  remove(notificationId: string): void {
    const currentNotifications = this.notificationsSubject.value;
    const filteredNotifications = currentNotifications.filter(n => n.id !== notificationId);
    
    this.notificationsSubject.next(filteredNotifications);
    this.saveNotificationsToStorage();
  }

  markAsRead(notificationId: string): void {
    const currentNotifications = this.notificationsSubject.value;
    const updatedNotifications = currentNotifications.map(n => 
      n.id === notificationId ? { ...n, read: true } : n
    );
    
    this.notificationsSubject.next(updatedNotifications);
    this.saveNotificationsToStorage();
  }

  markAsUnread(notificationId: string): void {
    const currentNotifications = this.notificationsSubject.value;
    const updatedNotifications = currentNotifications.map(n => 
      n.id === notificationId ? { ...n, read: false } : n
    );
    
    this.notificationsSubject.next(updatedNotifications);
    this.saveNotificationsToStorage();
  }

  markAllAsRead(): void {
    const currentNotifications = this.notificationsSubject.value;
    const updatedNotifications = currentNotifications.map(n => ({ ...n, read: true }));
    
    this.notificationsSubject.next(updatedNotifications);
    this.saveNotificationsToStorage();
  }

  clear(): void {
    this.notificationsSubject.next([]);
    this.saveNotificationsToStorage();
  }

  // Convenience methods for different notification types
  info(title: string, message: string, options?: Partial<Notification>): string {
    return this.add({
      type: 'info',
      icon: 'info',
      title,
      message,
      read: false,
      isAlert: false,
      ...options
    });
  }

  success(title: string, message: string, options?: Partial<Notification>): string {
    return this.add({
      type: 'success',
      icon: 'check-circle',
      title,
      message,
      read: false,
      isAlert: false,
      ...options
    });
  }

  warning(title: string, message: string, options?: Partial<Notification>): string {
    return this.add({
      type: 'warning',
      icon: 'alert-triangle',
      title,
      message,
      read: false,
      isAlert: true,
      ...options
    });
  }

  error(title: string, message: string, options?: Partial<Notification>): string {
    return this.add({
      type: 'danger',
      icon: 'alert-circle',
      title,
      message,
      read: false,
      isAlert: true,
      ...options
    });
  }

  alert(title: string, message: string, options?: Partial<Notification>): string {
    return this.add({
      type: 'danger',
      icon: 'alert-triangle',
      title,
      message,
      read: false,
      isAlert: true,
      ...options
    });
  }

  // System notifications for SM Momsy context
  orderCreated(orderId: string, customerName: string): string {
    return this.add({
      type: 'info',
      icon: 'package',
      title: 'Nuovo Ordine Creato',
      message: `Ordine #${orderId} creato per ${customerName}`,
      read: false,
      isAlert: false,
      category: 'orders',
      metadata: { orderId, customerName }
    });
  }

  orderStatusChanged(orderId: string, newStatus: string): string {
    const statusIcons: Record<string, string> = {
      'confirmed': 'check-circle',
      'shipped': 'truck',
      'delivered': 'package-check',
      'cancelled': 'x-circle'
    };

    const isAlert = newStatus === 'cancelled';
    
    return this.add({
      type: isAlert ? 'warning' : 'info',
      icon: statusIcons[newStatus] || 'package',
      title: 'Stato Ordine Aggiornato',
      message: `Ordine #${orderId} è ora ${newStatus}`,
      read: false,
      isAlert,
      category: 'orders',
      metadata: { orderId, status: newStatus }
    });
  }

  containerTracking(containerNumber: string, location: string): string {
    return this.add({
      type: 'info',
      icon: 'map-pin',
      title: 'Aggiornamento Container',
      message: `Container ${containerNumber} è ora in ${location}`,
      read: false,
      isAlert: false,
      category: 'tracking',
      metadata: { containerNumber, location }
    });
  }

  paymentReceived(amount: number, invoiceId: string): string {
    return this.add({
      type: 'success',
      icon: 'credit-card',
      title: 'Pagamento Ricevuto',
      message: `Pagamento di €${amount.toFixed(2)} ricevuto per fattura #${invoiceId}`,
      read: false,
      isAlert: false,
      category: 'payments',
      metadata: { amount, invoiceId }
    });
  }

  systemMaintenance(startTime: Date, duration: string): string {
    return this.add({
      type: 'warning',
      icon: 'settings',
      title: 'Manutenzione Programmata',
      message: `Sistema in manutenzione dalle ${startTime.toLocaleTimeString()} per ${duration}`,
      read: false,
      isAlert: true,
      category: 'system',
      metadata: { startTime, duration }
    });
  }

  // Getters
  getAllNotifications(): Notification[] {
    return this.notificationsSubject.value;
  }

  getUnreadNotifications(): Notification[] {
    return this.notificationsSubject.value.filter(n => !n.read);
  }

  getNotificationsByType(type: string): Notification[] {
    return this.notificationsSubject.value.filter(n => n.type === type);
  }

  getNotificationsByCategory(category: string): Notification[] {
    return this.notificationsSubject.value.filter(n => n.category === category);
  }

  getAlertNotifications(): Notification[] {
    return this.notificationsSubject.value.filter(n => n.isAlert);
  }

  getUnreadCount(): number {
    return this.getUnreadNotifications().length;
  }

  getUnreadAlertCount(): number {
    return this.notificationsSubject.value.filter(n => !n.read && n.isAlert).length;
  }

  // Preferences management
  updatePreferences(preferences: Partial<NotificationPreferences>): void {
    const currentPreferences = this.preferencesSubject.value;
    const updatedPreferences = { ...currentPreferences, ...preferences };
    
    this.preferencesSubject.next(updatedPreferences);
    this.savePreferencesToStorage();
  }

  getPreferences(): NotificationPreferences {
    return this.preferencesSubject.value;
  }

  // Time formatting utility
  formatRelativeTime(timestamp: Date): string {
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

  // Browser notifications
  async requestNotificationPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
      console.warn('Browser does not support notifications');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission === 'denied') {
      return false;
    }

    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  private triggerBrowserNotification(notification: Notification): void {
    const preferences = this.preferencesSubject.value;
    
    if (!preferences.enablePush || Notification.permission !== 'granted') {
      return;
    }

    // Check if notifications are enabled for this category
    if (notification.category && preferences.categories[notification.category]) {
      if (!preferences.categories[notification.category].push) {
        return;
      }
    }

    // Check quiet hours
    if (this.isInQuietHours()) {
      return;
    }

    // Create browser notification
    const browserNotification = new Notification(notification.title, {
      body: notification.message,
      icon: '/assets/icons/icon-192x192.png',
      badge: '/assets/icons/badge-72x72.png',
      tag: `sm-notification-${notification.id}`,
      data: notification,
      requireInteraction: notification.isAlert
    });

    browserNotification.onclick = () => {
      window.focus();
      browserNotification.close();
      
      if (notification.action) {
        notification.action.callback();
      }
    };

    // Auto close non-alert notifications after 5 seconds
    if (!notification.isAlert) {
      setTimeout(() => {
        browserNotification.close();
      }, 5000);
    }
  }

  private isInQuietHours(): boolean {
    const preferences = this.preferencesSubject.value;
    
    if (!preferences.quietHours.enabled) {
      return false;
    }

    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    
    const [startHour, startMin] = preferences.quietHours.start.split(':').map(Number);
    const [endHour, endMin] = preferences.quietHours.end.split(':').map(Number);
    
    const startTime = startHour * 60 + startMin;
    const endTime = endHour * 60 + endMin;

    if (startTime <= endTime) {
      return currentTime >= startTime && currentTime <= endTime;
    } else {
      // Quiet hours span midnight
      return currentTime >= startTime || currentTime <= endTime;
    }
  }

  // Storage methods
  private saveNotificationsToStorage(): void {
    try {
      const notifications = this.notificationsSubject.value;
      // Keep only last 100 notifications to prevent storage bloat
      const notificationsToSave = notifications.slice(0, 100);
      localStorage.setItem('sm-notifications', JSON.stringify(notificationsToSave));
    } catch (error) {
      console.warn('Failed to save notifications to storage:', error);
    }
  }

  private loadNotificationsFromStorage(): void {
    try {
      const stored = localStorage.getItem('sm-notifications');
      if (stored) {
        const notifications = JSON.parse(stored);
        // Convert timestamp strings back to Date objects
        const parsedNotifications = notifications.map((n: any) => ({
          ...n,
          timestamp: new Date(n.timestamp)
        }));
        this.notificationsSubject.next(parsedNotifications);
      }
    } catch (error) {
      console.warn('Failed to load notifications from storage:', error);
    }
  }

  private savePreferencesToStorage(): void {
    try {
      const preferences = this.preferencesSubject.value;
      localStorage.setItem('sm-notification-preferences', JSON.stringify(preferences));
    } catch (error) {
      console.warn('Failed to save preferences to storage:', error);
    }
  }

  private loadPreferencesFromStorage(): void {
    try {
      const stored = localStorage.getItem('sm-notification-preferences');
      if (stored) {
        const preferences = JSON.parse(stored);
        this.preferencesSubject.next(preferences);
      }
    } catch (error) {
      console.warn('Failed to load preferences from storage:', error);
    }
  }

  private getDefaultPreferences(): NotificationPreferences {
    return {
      enablePush: true,
      enableEmail: true,
      enableInApp: true,
      categories: {
        orders: { enabled: true, push: true, email: true },
        tracking: { enabled: true, push: true, email: false },
        payments: { enabled: true, push: true, email: true },
        system: { enabled: true, push: true, email: false }
      },
      quietHours: {
        enabled: false,
        start: '22:00',
        end: '08:00'
      }
    };
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Clean up old notifications (call this periodically)
  cleanupOldNotifications(daysToKeep: number = 30): void {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    
    const currentNotifications = this.notificationsSubject.value;
    const filteredNotifications = currentNotifications.filter(
      n => n.timestamp > cutoffDate
    );
    
    if (filteredNotifications.length !== currentNotifications.length) {
      this.notificationsSubject.next(filteredNotifications);
      this.saveNotificationsToStorage();
    }
  }
}