// alerts-arriving-panel.component.ts
import { Component, OnInit, OnDestroy, ViewChild, ElementRef, HostListener, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { 
  TrackingAlert, 
  Tracking, 
  getDaysUntilArrival, 
  formatRelativeTime,
  getAlertSeverityColor 
} from '../../../../models/tracking.model';

@Component({
  selector: 'app-alerts-arriving-panel',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  templateUrl: './alerts-arriving-panel.component.html',
  styleUrls: ['./alerts-arriving-panel.component.scss']
})
export class AlertsArrivingPanelComponent implements OnInit, OnDestroy {
  @ViewChild('panelContent') panelContent!: ElementRef;
  @Output() alertClicked = new EventEmitter<TrackingAlert>();
  @Output() trackingClicked = new EventEmitter<Tracking>();
  private destroy$ = new Subject<void>();

  // State
  isVisible = false;
  activeTab: 'alerts' | 'arriving' = 'alerts';
  
  // Data
  alerts: TrackingAlert[] = [];
  arrivingSoon: Tracking[] = [];

  // Tabs
  tabs = [
    { id: 'alerts' as const, label: 'Active Alerts', icon: 'alert-circle', count: 0 },
    { id: 'arriving' as const, label: 'Arriving Soon', icon: 'package', count: 0 }
  ];

  // Panel swipe state (for mobile close gesture)
  private panelSwipeState = {
    isDragging: false,
    startY: 0,
    currentY: 0,
    velocity: 0,
    lastTime: 0
  };

  constructor() {}

  ngOnInit(): void {
    this.updateTabCounts();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ==================== PUBLIC API ====================

  open(tab?: 'alerts' | 'arriving'): void {
    if (tab) {
      this.activeTab = tab;
    }
    this.isVisible = true;
    document.body.classList.add('alerts-panel-open');
    
    setTimeout(() => {
      const panel = document.querySelector('.alerts-arriving-panel');
      if (panel) {
        panel.classList.add('slide-up-enter');
      }
    }, 10);
  }

  close(): void {
    const panel = document.querySelector('.alerts-arriving-panel');
    if (panel) {
      panel.classList.add('slide-down-exit');
      setTimeout(() => {
        this.isVisible = false;
        document.body.classList.remove('alerts-panel-open');
        panel.classList.remove('slide-up-enter', 'slide-down-exit');
      }, 300);
    } else {
      this.isVisible = false;
      document.body.classList.remove('alerts-panel-open');
    }
  }

  toggle(): void {
    if (this.isVisible) {
      this.close();
    } else {
      this.open();
    }
  }

  setActiveTab(tabId: 'alerts' | 'arriving'): void {
    this.activeTab = tabId;
  }

  /**
   * Set data from parent component
   */
  setData(alerts: TrackingAlert[], arrivingSoon: Tracking[]): void {
    this.alerts = alerts;
    this.arrivingSoon = arrivingSoon;
    this.updateTabCounts();
  }

  // ==================== KEYBOARD HANDLING ====================

  @HostListener('document:keydown.escape', ['$event'])
  onEscapeKey(event: KeyboardEvent): void {
    if (this.isVisible) {
      this.close();
    }
  }

  // ==================== MOBILE SWIPE HANDLING ====================

  @HostListener('touchstart', ['$event'])
  onPanelTouchStart(event: TouchEvent): void {
    if (!this.isVisible) return;
    
    const touch = event.touches[0];
    this.panelSwipeState = {
      isDragging: true,
      startY: touch.clientY,
      currentY: touch.clientY,
      velocity: 0,
      lastTime: Date.now()
    };
  }

  @HostListener('touchmove', ['$event'])
  onPanelTouchMove(event: TouchEvent): void {
    if (!this.panelSwipeState.isDragging || !this.isVisible) return;

    const touch = event.touches[0];
    const currentTime = Date.now();
    const deltaY = touch.clientY - this.panelSwipeState.currentY;
    const deltaTime = currentTime - this.panelSwipeState.lastTime;

    this.panelSwipeState.currentY = touch.clientY;
    this.panelSwipeState.velocity = deltaTime > 0 ? deltaY / deltaTime : 0;
    this.panelSwipeState.lastTime = currentTime;

    const swipeDistance = touch.clientY - this.panelSwipeState.startY;

    // Only allow downward swipe when at top of scroll
    if (swipeDistance > 0 && this.isAtTopOfList()) {
      const resistance = Math.min(swipeDistance / 3, 100);
      const panel = document.querySelector('.alerts-arriving-panel') as HTMLElement;
      if (panel) {
        panel.style.transform = `translateX(0) translateY(${resistance}px)`;
        panel.style.transition = 'none';
      }
    }
  }

  @HostListener('touchend', ['$event'])
  onPanelTouchEnd(event: TouchEvent): void {
    if (!this.panelSwipeState.isDragging || !this.isVisible) return;

    const swipeDistance = this.panelSwipeState.currentY - this.panelSwipeState.startY;
    const velocity = this.panelSwipeState.velocity;

    const panel = document.querySelector('.alerts-arriving-panel') as HTMLElement;
    if (panel) {
      panel.style.transform = '';
      panel.style.transition = '';
    }

    // Close if swipe down is significant
    if ((velocity > 0.5 && swipeDistance > 50) || swipeDistance > 150) {
      this.close();
    }

    this.panelSwipeState.isDragging = false;
  }

  private isAtTopOfList(): boolean {
    if (!this.panelContent?.nativeElement) return true;
    return this.panelContent.nativeElement.scrollTop <= 10;
  }

  // ==================== HELPERS ====================

  private updateTabCounts(): void {
    this.tabs[0].count = this.alerts.filter(a => !a.resolved).length;
    this.tabs[1].count = this.arrivingSoon.length;
  }

  getEmptyStateMessage(): string {
    switch (this.activeTab) {
      case 'alerts':
        return 'No active alerts at the moment';
      case 'arriving':
        return 'No containers arriving soon';
      default:
        return 'No data available';
    }
  }

  trackByAlert(index: number, alert: TrackingAlert): string {
    return alert.id || index.toString();
  }

  trackByTracking(index: number, tracking: Tracking): string {
    return tracking.id ?? index.toString();
  }

  trackByTab(index: number, tab: any): string {
    return tab.id;
  }

    /**
   * Handle alert item click
   */
  onAlertClick(alert: TrackingAlert): void {
    this.alertClicked.emit(alert);
  }

  /**
   * Handle tracking item click
   */
  onTrackingClick(tracking: Tracking): void {
    this.trackingClicked.emit(tracking);
  }
  // Expose utility functions to template
  getDaysUntilArrival = getDaysUntilArrival;
  formatRelativeTime = formatRelativeTime;
  getAlertSeverityColor = getAlertSeverityColor;
}