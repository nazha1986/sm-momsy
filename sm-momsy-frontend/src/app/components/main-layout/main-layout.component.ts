// src/app/components/main-layout/main-layout.component.ts
import { CommonModule } from '@angular/common';
import { Component, HostListener, OnDestroy, OnInit, ViewChild, ViewContainerRef, AfterViewInit } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { FeatherModule } from 'angular-feather';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';
import { PWAService } from '../../services/pwa.service';
import { SidebarService } from '../../services/sidebar.service';
import { MobileExperienceService } from '../../services/mobile-experience.service';
import { PWAPromptComponent } from '../pwa-prompt/pwa-prompt.component';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { ToastComponent } from '../shared/toast/toast.component';
import { AlertService } from '../../services/alert.service';
import { ModalService } from '../../services/modal.service';
import { MobileBottomNavComponent } from '../mobile-bottom-nav/mobile-bottom-nav.component';
import { MobileFabComponent } from '../mobile-fab/mobile-fab.component';
import { NotificationPanelComponent } from '../shared/notification-panel/notification-panel.component';
import { NotificationService } from '../../services/notification.service';
import { User } from '../../models/user.model';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    SidebarComponent,
    PWAPromptComponent,
    FeatherModule,
    ToastComponent,
    MobileBottomNavComponent,
    MobileFabComponent,
    NotificationPanelComponent
  ],
  templateUrl: './main-layout.component.html',
  styleUrls: ['./main-layout.component.scss']
})
export class MainLayoutComponent implements OnInit, OnDestroy, AfterViewInit {

  // Core Properties
  currentUser: User | null = null;
  sidebarCollapsed = false;
  sidebarMobileOpen = false;
  isMobile = false;
  isPWAStandalone = false;
  isOnline = true;
  canInstallUpdate = false;

  // Mobile Experience Properties
  showMobileHeader = false;
  isPullToRefreshActive = false;
  notificationCount = 3;
  currentTime = new Date();

  private destroy$ = new Subject<void>();

  // ViewChild for Services
  @ViewChild('alertContainer', { read: ViewContainerRef }) alertContainer!: ViewContainerRef;
  @ViewChild('modalContainer', { read: ViewContainerRef }) modalContainer!: ViewContainerRef;
  @ViewChild(NotificationPanelComponent) notificationPanel!: NotificationPanelComponent;

  constructor(
    private authService: AuthService,
    public sidebarService: SidebarService,
    private pwaService: PWAService,
    private mobileExperienceService: MobileExperienceService,
    private router: Router,
    private alertService: AlertService,
    private modalService: ModalService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.setupSubscriptions();
    this.initializeMobileExperience();
    this.setupTimeUpdater();
    this.notificationService.notifications$
      .pipe(takeUntil(this.destroy$))
      .subscribe(notifications => {
        this.notificationCount = notifications.filter(n => !n.read).length;
      });
  }

  ngAfterViewInit(): void {
    this.alertService.setContainer(this.alertContainer);
    if (this.modalContainer) {
      this.modalService.setViewContainer(this.modalContainer);
    }
    // setTimeout(()=>this.createSampleNotifications(),15000)
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  @HostListener('window:resize', ['$event'])
  onResize(): void {
    this.checkIfMobile();
  }

  private setupSubscriptions(): void {
    // Existing subscriptions
    this.authService.currentUser$
      .pipe(takeUntil(this.destroy$))
      .subscribe(user => {
        this.currentUser = user;
      });

    this.sidebarService.collapsed$
      .pipe(takeUntil(this.destroy$))
      .subscribe(collapsed => {
        this.sidebarCollapsed = collapsed;
      });

    this.sidebarService.mobileOpen$
      .pipe(takeUntil(this.destroy$))
      .subscribe(mobileOpen => {
        this.sidebarMobileOpen = mobileOpen;
      });

    // PWA subscriptions
    this.pwaService.isOnline$
      .pipe(takeUntil(this.destroy$))
      .subscribe(isOnline => {
        this.isOnline = isOnline;
      });

    this.pwaService.updateAvailable$
      .pipe(takeUntil(this.destroy$))
      .subscribe(updateAvailable => {
        this.canInstallUpdate = updateAvailable;
      });

    // Mobile Experience subscriptions
    this.mobileExperienceService.deviceInfo$
      .pipe(takeUntil(this.destroy$))
      .subscribe(deviceInfo => {
        this.isMobile = deviceInfo.isMobile;
        this.isPWAStandalone = deviceInfo.isPWA;
      });

    this.mobileExperienceService.showMobileHeader$
      .pipe(takeUntil(this.destroy$))
      .subscribe(show => {
        this.showMobileHeader = show;
      });
  }

  private initializeMobileExperience(): void {
    this.checkIfMobile();
    this.isPWAStandalone = this.pwaService.isPWAStandalone();
    
    if (this.isMobile) {
      document.body.classList.add('mobile-layout');
      if (this.isPWAStandalone) {
        document.body.classList.add('pwa-standalone');
      }
    } else {
      document.body.classList.remove('mobile-layout', 'pwa-standalone');
    }
  }

  private checkIfMobile(): void {
    const wasMobile = this.isMobile;
    this.isMobile = window.innerWidth < 768;

    if (wasMobile && !this.isMobile) {
      this.sidebarService.closeMobile();
    }
  }

  private setupTimeUpdater(): void {
    setInterval(() => {
      this.currentTime = new Date();
    }, 60000); // Update every minute
  }

  // Mobile-specific methods
  openMobileMenu(): void {
    this.sidebarService.toggleMobile();
    // Add haptic feedback
    this.mobileExperienceService.hapticFeedback('light');
  }

  showNotifications(): void {
    if (this.notificationPanel) {
      this.notificationPanel.toggle();
    }
    this.mobileExperienceService.hapticFeedback('light');
  }

  private createSampleNotifications(): void {
    // Notifica ordine
    this.notificationService.orderCreated('ORD-001', 'Mario Rossi');
    
    // Notifica container
    this.notificationService.containerTracking('CONT123456', 'Porto di Genova');
    
    // Notifica pagamento
    this.notificationService.paymentReceived(15000, 'INV-2024-001');
    
    // Notifica di sistema
    this.notificationService.warning(
      'Manutenzione Programmata',
      'Il sistema sarà in manutenzione domenica dalle 02:00 alle 06:00'
    );
  }

  navigateToProfilePage(event: any): void {
    this.router.navigate(['/profile']);
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  get userInitials(): string {
    if (!this.currentUser) {
      return 'SM';
    }
    const parts = this.currentUser.firstName.split(' ');
    const firstInitial = parts[0] ? parts[0].charAt(0) : '';
    const lastInitial = parts.length > 1 && parts[1] ? parts[1].charAt(0) : '';
    return (firstInitial + lastInitial).toUpperCase();
  }

  // Utility methods for template
  get isMobileStandalone(): boolean {
    return this.isMobile && this.isPWAStandalone;
  }

  get showDesktopSidebar(): boolean {
    return !this.isMobile;
  }

  get showMobileBottomNav(): boolean {
    return this.isMobile;
  }

  get showMobileFab(): boolean {
    return this.isMobile;
  }
}