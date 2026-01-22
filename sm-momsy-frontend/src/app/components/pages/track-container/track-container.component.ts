// src/app/components/pages/track-container/track-container.component.ts

// ==================== IMPORTS - CORRETTI ====================
import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { BehaviorSubject, Subject, firstValueFrom } from 'rxjs';
import { takeUntil, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { FeatherModule } from 'angular-feather';

// Components
import { PaginationInfoComponent } from '../../shared/pagination/pagination-info.component';
import { LoadMoreComponent } from '../../shared/pagination/load-more.component';
import { TabGroupComponent } from '../../shared/tabs/tab-group.component';
import { TabPaneComponent } from '../../shared/tabs/tab-pane.component';
import { TriggerDirective } from '../../shared/directives/trigger.directive';
import { AlertComponent, BadgeComponent, DropdownComponent, ModalComponent, SkeletonComponent, SpinnerComponent, StatusBadgeComponent, TagComponent } from '../../shared';
import { DrawerComponent } from '../../shared/drawer/drawer.component';
import { DropdownDividerComponent, DropdownItemComponent } from '../../shared/dropdown/dropdown-item.component';

// Models - ✅ CORRETTI
import {
  Tracking,
  TrackingStats,
  TrackingFilters,
  AppliedFilter,
  Carrier,
  CreateTrackingRequest,
  UpdateTrackingRequest,
  TrackingEvent,
  TrackingAlert,
  CarrierRawEvent, // ✅ AGGIUNGI
  TrackingStatus, // ✅ AGGIUNGI
  getStatusColor,
  getStatusLabel,
  getStatusType,
  getDaysActive,
  getDaysUntilExpiry,
  getDaysUntilArrival,
  isEtaImminent,
  formatRelativeTime,
  getEventTypeIcon,
  getAlertSeverityColor,
  NotificationChannel,
  EventType,
  AlertSeverity,
  TrackingSystemState,
  TrackingLifecycleState,
  getProgressPercentage,
  convertPortsToCreatableOptions,
  mapTrackingResponse,
  mapEventResponse,
  mapAlertResponse
} from '../../../models/tracking.model';

// Services
import { ModalButton, ModalService } from '../../../services/modal.service';
import { ToastService } from '../../../services/toast.service';
import { AlertService } from '../../../services/alert.service';
import { AuthService } from '../../../services/auth.service';

// Page Components
import { MaritimeRouteComponent } from './maritime-route/maritime-route.component';
import { ProgressComponent } from '../../shared/progress/progress.component';
import { TimelineItem, TimelineTrackingComponent } from './timeline-tracking/timeline-tracking.comonent';
import { TimelineUtils } from '../../../utils/timeline-utils';
import { AlertsArrivingPanelComponent } from './alerts-arriving-panel/alerts-arriving-panel.component';
import { AlertDetailBottomSheetComponent } from './alert-detail-bottom-sheet/alert-detail-bottom-sheet.component';

// Directives & Pipes
import { HasRoleAndPermissionDirective } from '../../../directives/has-role-and-permission.directive';
import { HasPermissionPipe } from '../../../pipe/has-permission.pipe';
import { TrackingQueryParams, TrackingService } from '../../../services/tracking.service';
import { EnumsService } from '../../../services/enums.service';
import { LocationResponse, PortRequest, PortResponse } from '../../../clients/sm';
import { Utils } from '../../../utils/utils';
import { DatepickerComponent } from '../../shared/datepicker/datepicker.component';
import { CreateOptionEvent, SelectCreatableComponent, SelectCreatableOption } from '../../shared/select-dropdown/select-creatable.component';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-track-container',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    FeatherModule,
    BadgeComponent,
    StatusBadgeComponent,
    SkeletonComponent,
    SpinnerComponent,
    AlertComponent,
    TagComponent,
    ModalComponent,
    DrawerComponent,
    DropdownComponent,
    DropdownItemComponent,
    DropdownDividerComponent,
    PaginationInfoComponent,
    LoadMoreComponent,
    TabGroupComponent,
    TabPaneComponent,
    TriggerDirective,
    MaritimeRouteComponent,
    ProgressComponent,
    TimelineTrackingComponent,
    AlertsArrivingPanelComponent,
    AlertDetailBottomSheetComponent,
    HasRoleAndPermissionDirective,
    HasPermissionPipe,
    DatepickerComponent,
    SelectCreatableComponent
  ],
  templateUrl: './track-container.component.html',
  styleUrls: ['./track-container.component.scss']
})
export class TrackContainerComponent implements OnInit, OnDestroy {
  // ===========================
  // ViewChild References
  // ===========================
  @ViewChild('trackingModal') trackingModal!: ModalComponent;
  @ViewChild('trackingDrawer') trackingDrawer!: DrawerComponent;
  @ViewChild('carrierRequestModal') carrierRequestModal!: ModalComponent;
  @ViewChild('alertDetailModal') alertDetailModal!: ModalComponent;
  @ViewChild(TabGroupComponent) tabGroup!: TabGroupComponent;
  @ViewChild('alertsArrivingPanel') alertsArrivingPanel!: AlertsArrivingPanelComponent;
  @ViewChild(AlertDetailBottomSheetComponent) alertBottomSheet!: AlertDetailBottomSheetComponent;
  @ViewChild('bulkActionModal') bulkActionModal!: ModalComponent;

  // ===========================
  // Component Lifecycle
  // ===========================
  private destroy$ = new Subject<void>();

  // ===========================
  // Data State
  // ===========================
  allTrackings: Tracking[] = [];
  carriers: Carrier[] = [];
  stats$ = new BehaviorSubject<TrackingStats>({
    totalActive: 0,
    arrivingSoon: 0,
    totalAlerts: 0,
    byCarrier: {},
    byStatus: {}
  });

  // ===========================
  // UI State
  // ===========================
  loading = true;
  loadingRefresh = false;
  loadingClearFilters = false;
  loadingSavingNotification = false;
  loadingSavingTrackSettings = false;
  showFilters = false;
  viewMode: 'table' | 'cards' = 'table';
  currentTracking: Tracking | null = null;
  dropdownOpen: string | null = null;

  // ===========================
  // Alert Widget State
  // ===========================
  selectedAlert: TrackingAlert | null = null;
  alertFilter: 'today' | 'week' | 'month' = 'week';
  arrivingFilter: 'today' | 'week' | 'month' = 'week';
  loadingAlerts = false;
  loadingArrivingSoon = false;

  // Independent data for widgets
  private widgetAlerts: TrackingAlert[] = [];
  private widgetArrivingSoon: Tracking[] = [];
  today: Date = new Date();
  // ===========================
  // Modal State - Wizard
  // ===========================
  currentWizardStep: 1 | 2 | 3 | 4 = 1;
  wizardSteps = [
    { number: 1, title: 'Carrier Selection', completed: false },
    { number: 2, title: 'Tracking Details', completed: false },
    { number: 3, title: 'Notification Preferences', completed: false },
    { number: 4, title: 'Review', completed: false }
  ];
  selectedCarrier: Carrier | null = null;
  selectedCarrierRequested = false;
  showCarrierError = false;

  // Creation Progress
  creationStatus: 'idle' | 'creating' | 'completed' | 'error' = 'idle';
  creationStatusMessage = '';
  creationProgress = 0;

  // ===========================
  // Forms
  // ===========================
  trackingForm!: FormGroup;
  carrierRequestForm!: FormGroup;
  bulkActionForm!: FormGroup;
  configForm?: FormGroup;
  notificationForm?: FormGroup;

  // ===========================
  // Notification Contacts
  // ===========================
  notificationEmails: string[] = [];
  notificationPhones: string[] = [];
  notificationWhatsappNumbers: string[] = [];
  tempEmail = '';
  tempPhone = '';
  tempWhatsapp = '';

  // ===========================
  // Table View State
  // ===========================
  tableView = {
    filters: {
      search: '',
      carrierId: 'all',
      status: 'all'
    } as TrackingFilters,
    appliedFilters: [] as AppliedFilter[],
    searchSubject: new Subject<string>(),
    sortColumn: 'currentETA',
    sortDirection: 'asc' as 'asc' | 'desc',
    currentPage: 1,
    pageSize: 5,
    pageSizeOptions: [5, 10, 25, 50],
    paginatedTrackings: [] as Tracking[],
    totalTrackings: 0,
    selectedTrackings: new Set<string>()
  };

  // ===========================
  // Cards View State
  // ===========================
  cardsView = {
    filters: {
      search: '',
      carrierId: 'all',
      status: 'all'
    } as TrackingFilters,
    appliedFilters: [] as AppliedFilter[],
    searchSubject: new Subject<string>(),
    displayedTrackings$: new BehaviorSubject<Tracking[]>([]),
    pageSize: 12,
    currentLoadedCount: 0,
    isLoadingMore: false,
    hasMoreToLoad: true,
    totalTrackings: 0,
    selectedTrackings: new Set<string>()
  };

  // ===========================
  // Drawer State
  // ===========================
  refreshingTracking = false;
  eventViewMode: 'normalized' | 'carrier' = 'normalized';
  private expandedRawEvents = new Set<CarrierRawEvent>();
  loadingDrawerData = false;
  timelineTrackingEventItems: TimelineItem[] = [];
  editingConfig = false;
  editingNotifications = false;
  locations: LocationResponse[] = [];
  ports: PortResponse[] = [];
  portSelectOptions: SelectCreatableOption[] = [];;
  // ===========================
  // Constructor & Services
  // ===========================
  constructor(
    private fb: FormBuilder,
    private trackingService: TrackingService,
    private modalService: ModalService,
    private toastService: ToastService,
    private alertService: AlertService,
    private authService: AuthService,
    private enumsService: EnumsService,
    private route: ActivatedRoute
  ) {
    this.initializeForms();
    this.setupSearchSubscriptions();
  }

  // ===========================
  // Lifecycle Hooks
  // ===========================
  ngOnInit(): void {
    this.loadCarriers();
    this.loadTrackings();
    this.loadStats();
    this.loadWidgetData();
    this.checkUrlForTrackingId();
    this.enumsService.locations$
      .pipe(takeUntil(this.destroy$))
      .subscribe(locations => {
        Object.assign(this.locations, locations);
      });

    this.enumsService.ports$
      .pipe(takeUntil(this.destroy$))
      .subscribe(ports => {
        this.ports = ports;
        this.portSelectOptions = convertPortsToCreatableOptions(ports);
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ===========================
  // Initialization Methods
  // ===========================
  private initializeForms(): void {
    this.trackingForm = this.fb.group({
      trackingId: ['', [Validators.required, Validators.minLength(8)]],
      description: [''],
      originPortNumber: ['', Validators.required],
      destinationPortNumber: ['', Validators.required],
      containerLoadDatetime: [new Date(), Validators.required],
      maxDurationDays: [60, [Validators.required, Validators.min(7), Validators.max(180)]],
      checkFrequency: [2, Validators.required],
      notifyInApp: [true],
      notifyEmail: [false],
      notifyWhatsapp: [false],
      notifySMS: [false],
      triggerStatusChange: [true],
      triggerEtaImminent: [true],
      triggerDelays: [true],
      triggerAllUpdates: [false]
    });

    this.carrierRequestForm = this.fb.group({
      name: ['', Validators.required],
      website: [''],
      notes: ['']
    });

    this.bulkActionForm = this.fb.group({
      action: [''],
      pauseReason: ['']
    });
  }

    private checkUrlForTrackingId(): void {
    this.route.paramMap
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        const trackingId = params.get('trackingId');
        
        if (trackingId) {
          // ✅ Aspetta che i dati siano caricati prima di aprire il drawer
          setTimeout(() => {
            this.openTrackingDrawerFromUrl(trackingId);
          }, 1000); // Delay per assicurarsi che loadTrackings() sia completato
        }
      });
  }

  private async openTrackingDrawerFromUrl(trackingId: string): Promise<void> {
    try {
      // Verifica permessi
      if (!this.authService.hasPermission('track_container', 'view')) {
        this.toastService.error(
          'You do not have permission to view this tracking',
          'Permission Denied'
        );
        return;
      }

      this.loadingDrawerData = true;
      
      // Carica il tracking detail
      const tracking = await firstValueFrom(
        this.trackingService.getTrackingDetail(trackingId)
      );

      if (tracking) {
        this.currentTracking = tracking;
        
        // Prepara eventi timeline
        if (tracking.events && tracking.events.length > 0) {
          this.timelineTrackingEventItems = TimelineTrackingComponent.fromTrackingEvents(
            tracking.events as TrackingEvent[]
          );
        } else {
          this.timelineTrackingEventItems = [];
        }
        // ✅ Apri il drawer
        this.trackingDrawer?.open();
        this.loadingDrawerData = false;
      } else {
        throw new Error('Tracking not found');
      }
      
    } catch (error: any) {
      console.error('Failed to load tracking from URL:', error);
      this.loadingDrawerData = false;
      
      // ✅ Gestione errori specifici
      if (error.status === 403) {
        this.toastService.error(
          'You do not have permission to view this tracking',
          'Permission Denied'
        );
      } else if (error.status === 404) {
        this.toastService.error(
          'Tracking not found or has been deleted',
          'Not Found'
        );
      } else {
        this.toastService.error(
          'Failed to load tracking details',
          'Error'
        );
      }
    }
  }

  private setupSearchSubscriptions(): void {
    // Table search
    this.tableView.searchSubject
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(search => {
        this.tableView.filters.search = search;
        this.tableView.currentPage = 1;
        this.applyTableFilters();
      });

    // Cards search
    this.cardsView.searchSubject
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(search => {
        this.cardsView.filters.search = search;
        this.resetCardsScroll();
        this.applyCardsFilters();
      });
  }

  // ===========================
  // Data Loading Methods - ✅ BACKEND INTEGRATED
  // ===========================

  private loadCarriers(): void {
    this.trackingService.getAllCarriers()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (carriers) => {
          this.carriers = carriers;
        },
        error: (error) => {
          console.error('Failed to load carriers:', error);
          this.toastService.error('Failed to load carriers', 'Error');
        }
      });
  }

  private loadStats(): void {
    this.trackingService.getTrackingStats()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (stats) => {
          this.stats$.next(stats);
        },
        error: (error) => {
          console.error('Failed to load stats:', error);
        }
      });
  }

  loadTrackings(): void {
    this.loading = true;
    this.loadingRefresh = true;

    const params = this.buildApiParams();

    this.trackingService.getAllTrackings(params)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.allTrackings = response.trackings;

          if (this.viewMode === 'table') {
            this.applyTableFilters();
          } else {
            this.applyCardsFilters();
          }

          this.loading = false;
          this.loadingRefresh = false;

          // Refresh widget data
          this.loadWidgetData();
        },
        error: (error) => {
          console.error('Failed to load trackings:', error);
          this.toastService.error('Failed to load trackings', 'Error');
          this.loading = false;
          this.loadingRefresh = false;
        }
      });
  }

  private buildApiParams(): TrackingQueryParams {
    const filters = this.currentFilters;

    const params: TrackingQueryParams = {
      search: filters.search || undefined,
      carrierId: filters.carrierId !== 'all' ? filters.carrierId : undefined,
      page: this.viewMode === 'table' ? this.tableView.currentPage - 1 : 0,
      size: this.viewMode === 'table' ? this.tableView.pageSize : 100
    };

    // ✅ Map frontend status to backend states with proper casting
    if (filters.status && filters.status !== 'all') {
      switch (filters.status) {
        case 'ACTIVE':
          params.systemState = 'TRACKING_ACTIVE' as TrackingSystemState;
          break;
        case 'PAUSED':
          params.systemState = 'TRACKING_PAUSED' as TrackingSystemState;
          break;
        case 'COMPLETED':
          params.lifecycleState = 'DELIVERED' as TrackingLifecycleState;
          break;
        case 'ERROR':
          params.systemState = 'NO_DATA_AVAILABLE' as TrackingSystemState;
          break;
        default:
          // Try as lifecycle state
          params.lifecycleState = filters.status as TrackingLifecycleState;
      }
    }

    return params;
  }

  // ===========================
  // Widget Data Loading - ✅ BACKEND INTEGRATED
  // ===========================

  private loadWidgetData(): void {
    this.loadWidgetAlerts();
    this.loadWidgetArrivingSoon();
  }

  private loadWidgetAlerts(): void {
    this.loadingAlerts = true;

    const params = { limit: 50 };

    this.trackingService.getActiveAlerts(params)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (alerts) => {
          // Filter by date range if needed
          this.widgetAlerts = this.filterAlertsByTimeRange(alerts);
          this.loadingAlerts = false;
        },
        error: (error) => {
          console.error('Failed to load widget alerts:', error);
          this.loadingAlerts = false;
        }
      });
  }

  private loadWidgetArrivingSoon(): void {
    this.loadingArrivingSoon = true;

    const params = this.getArrivingFilterParams();

    this.trackingService.getArrivingSoon(params)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (trackings) => {
          this.widgetArrivingSoon = trackings;
          this.loadingArrivingSoon = false;
        },
        error: (error) => {
          console.error('Failed to load arriving soon:', error);
          this.loadingArrivingSoon = false;
        }
      });
  }

  onPortCreated(event: CreateOptionEvent, field: 'origin' | 'destination'): void {
    // 1. Converti l'etichetta del nuovo evento in minuscolo per un confronto case-insensitive
    const newLabelLower = event.createdOption.label.toLowerCase();

    // 2. Controlla se esiste già un'opzione con la stessa etichetta
    const alreadyExists = this.portSelectOptions.some(existingOption => {
      // 3. Converti l'etichetta dell'opzione esistente in minuscolo per il confronto
      const existingLabelLower = existingOption.label.toLowerCase();

      // 4. Restituisce true se le etichette in minuscolo sono identiche
      return existingLabelLower === newLabelLower;
    });

    // 5. Aggiungi l'opzione solo se non esiste già
    if (!alreadyExists) {
      this.portSelectOptions.push(event.createdOption);
    }
  }

  private filterAlertsByTimeRange(alerts: TrackingAlert[]): TrackingAlert[] {
    const now = new Date();
    let dateFrom: Date;

    switch (this.alertFilter) {
      case 'today':
        dateFrom = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        dateFrom = new Date(now);
        dateFrom.setDate(dateFrom.getDate() - 7);
        break;
      case 'month':
        dateFrom = new Date(now);
        dateFrom.setMonth(dateFrom.getMonth() - 1);
        break;
    }

    return alerts.filter(a => {
      const alertDate = new Date(a.createdAt_date);
      return alertDate >= dateFrom;
    });
  }

  private getArrivingFilterParams(): { daysThreshold: number; limit: number } {
    let daysThreshold = 30;

    switch (this.arrivingFilter) {
      case 'today':
        daysThreshold = 1;
        break;
      case 'week':
        daysThreshold = 7;
        break;
      case 'month':
        daysThreshold = 30;
        break;
    }

    return { daysThreshold, limit: 50 };
  }

  setAlertFilter(filter: 'today' | 'week' | 'month'): void {
    this.alertFilter = filter;
    this.loadWidgetAlerts();
  }

  setArrivingFilter(filter: 'today' | 'week' | 'month'): void {
    this.arrivingFilter = filter;
    this.loadWidgetArrivingSoon();
  }

  getFilteredWidgetAlerts(): TrackingAlert[] {
    return this.widgetAlerts.slice(0, 3);
  }

  getFilteredArrivingSoon(): Tracking[] {
    return this.widgetArrivingSoon.slice(0, 3);
  }

  // ===========================
  // Drawer Methods - ✅ BACKEND INTEGRATED
  // ===========================
  openTrackingDrawer(tracking: Tracking): void {
    // ✅ Guard clause per id
    if (!tracking.id) {
      this.toastService.error('Invalid tracking ID', 'Error');
      return;
    }

    this.currentTracking = null;
    this.loadingDrawerData = true;
    this.trackingDrawer?.open();

    this.trackingService.getTrackingDetail(tracking.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (fullTracking) => {
          this.currentTracking = fullTracking;

          if (fullTracking.events && fullTracking.events.length > 0) {
            this.timelineTrackingEventItems = TimelineTrackingComponent.fromTrackingEvents(
              fullTracking.events as TrackingEvent[]
            );
          } else {
            this.timelineTrackingEventItems = [];
          }

          this.loadingDrawerData = false;
        },
        error: (error) => {
          console.error('Failed to load tracking details:', error);
          this.loadingDrawerData = false;
          this.toastService.error('Failed to load tracking details', 'Error');
          this.trackingDrawer?.close();
        }
      });
  }
  async openTrackingDrawerFromWidget(trackingIdOrObject: string | Tracking): Promise<void> {
    let trackingId: string;

    if (typeof trackingIdOrObject === 'object') {
      trackingId = trackingIdOrObject.id || '';
    } else {
      trackingId = trackingIdOrObject;
    }

    // ✅ Guard clause
    if (!trackingId) {
      this.toastService.error('Invalid tracking ID', 'Error');
      return;
    }

    this.currentTracking = null;
    this.loadingDrawerData = true;
    this.trackingDrawer?.open();

    try {
      const tracking = await firstValueFrom(
        this.trackingService.getTrackingDetail(trackingId)
      );

      if (tracking) {
        this.currentTracking = tracking;

        if (tracking.events && tracking.events.length > 0) {
          this.timelineTrackingEventItems = TimelineTrackingComponent.fromTrackingEvents(
            tracking.events as TrackingEvent[]
          );
        } else {
          this.timelineTrackingEventItems = [];
        }

        this.loadingDrawerData = false;
      }
    } catch (error) {
      console.error('Failed to load tracking:', error);
      this.toastService.error('Failed to load tracking details', 'Error');
      this.loadingDrawerData = false;
      this.trackingDrawer?.close();
    }
  }

  refreshTrackingData(): void {
    if (!this.currentTracking || !this.currentTracking.id) {
      return;
    }

    this.refreshingTracking = true;
    this.loadingAlerts = true;

    this.trackingService.refreshTracking(this.currentTracking.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updatedTracking) => {
          // ✅ Guard clause
          if (!updatedTracking.id) {
            this.refreshingTracking = false;
            this.loadingAlerts = false;
            return;
          }

          // Reload full detail
          this.trackingService.getTrackingDetail(updatedTracking.id)
            .pipe(takeUntil(this.destroy$))
            .subscribe({
              next: (fullTracking) => {
                this.currentTracking = fullTracking;

                if (fullTracking.events && fullTracking.events.length > 0) {
                  this.timelineTrackingEventItems = TimelineTrackingComponent.fromTrackingEvents(
                    fullTracking.events as TrackingEvent[]
                  );
                }

                this.updateTrackingInList(fullTracking);
                this.refreshingTracking = false;
                this.loadingAlerts = false;
                this.toastService.success('Tracking data refreshed', 'Success');
              },
              error: (error) => {
                console.error('Failed to reload detail:', error);
                this.refreshingTracking = false;
                this.loadingAlerts = false;
              }
            });
        },
        error: (error) => {
          console.error('Failed to refresh tracking:', error);
          this.refreshingTracking = false;
          this.loadingAlerts = false;
          this.toastService.error('Failed to refresh tracking', 'Error');
        }
      });
  }

  // ===========================
  // Tracking Action Methods - ✅ BACKEND INTEGRATED
  // ===========================

  pauseTracking(tracking: Tracking): void {
    if (!this.authService.hasPermission('track_container', 'edit')) {
      this.toastService.error('You do not have permission to pause trackings', 'Permission Denied');
      return;
    }

    // ✅ Guard clause
    if (!tracking.id) {
      this.toastService.error('Invalid tracking ID', 'Error');
      return;
    }

    this.modalService.confirm({
      title: 'Pause Tracking',
      message: `Are you sure you want to pause tracking for ${tracking.trackingId}?`,
      confirmText: 'Pause',
      confirmType: 'warning',
      onConfirm: () => {
        this.trackingService.pauseTracking(tracking.id!, 'User paused')
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: (updated) => {
              this.updateTrackingInList(updated);
              this.toastService.success('Tracking paused', 'Success');
            },
            error: (error) => {
              console.error('Failed to pause tracking:', error);
              this.toastService.error('Failed to pause tracking', 'Error');
            }
          });
      }
    });
  }

  resumeTracking(tracking: Tracking): void {
    if (!this.authService.hasPermission('track_container', 'edit')) {
      this.toastService.error('You do not have permission to resume trackings', 'Permission Denied');
      return;
    }

    // ✅ Guard clause
    if (!tracking.id) {
      this.toastService.error('Invalid tracking ID', 'Error');
      return;
    }

    this.trackingService.resumeTracking(tracking.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updated) => {
          this.updateTrackingInList(updated);
          this.toastService.success('Tracking resumed', 'Success');
        },
        error: (error) => {
          console.error('Failed to resume tracking:', error);
          this.toastService.error('Failed to resume tracking', 'Error');
        }
      });
  }

  completeTracking(tracking: Tracking): void {
    if (!this.authService.hasPermission('track_container', 'edit')) {
      this.toastService.error('You do not have permission to complete trackings', 'Permission Denied');
      return;
    }

    // ✅ Guard clause
    if (!tracking.id) {
      this.toastService.error('Invalid tracking ID', 'Error');
      return;
    }

    this.modalService.confirm({
      title: 'Complete Tracking',
      message: `Mark tracking ${tracking.trackingId} as completed?`,
      confirmText: 'Complete',
      confirmType: 'success',
      onConfirm: () => {
        this.trackingService.completeTracking(tracking.id!, 'Manually completed')
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: (updated) => {
              this.updateTrackingInList(updated);
              this.toastService.success('Tracking completed', 'Success');
            },
            error: (error) => {
              console.error('Failed to complete tracking:', error);
              this.toastService.error('Failed to complete tracking', 'Error');
            }
          });
      }
    });
  }

  deleteTracking(tracking: Tracking): void {
    if (!this.authService.hasPermission('track_container', 'delete')) {
      this.toastService.error('You do not have permission to delete trackings', 'Permission Denied');
      return;
    }

    // ✅ Guard clause
    if (!tracking.id) {
      this.toastService.error('Invalid tracking ID', 'Error');
      return;
    }

    this.modalService.confirm({
      title: 'Delete Tracking',
      message: `Are you sure you want to delete tracking ${tracking.trackingId}? This action cannot be undone.`,
      confirmText: 'Delete',
      confirmType: 'danger',
      onConfirm: () => {
        this.trackingService.deleteTracking(tracking.id!)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: () => {
              this.allTrackings = this.allTrackings.filter(t => t.id !== tracking.id);

              if (this.viewMode === 'table') {
                this.applyTableFilters();
              } else {
                this.applyCardsFilters();
              }

              if (this.currentTracking?.id === tracking.id) {
                this.trackingDrawer.close();
              }

              this.loadStats();
              this.toastService.success('Tracking deleted', 'Success');
            },
            error: (error) => {
              console.error('Failed to delete tracking:', error);
              this.toastService.error('Failed to delete tracking', 'Error');
            }
          });
      }
    });
  }
  // ===========================
  // Alert Methods - ✅ BACKEND INTEGRATED
  // ===========================

  resolveAlert(alert: TrackingAlert): void {
    if (!this.authService.hasPermission('track_container', 'edit')) {
      this.toastService.error('You do not have permission to resolve alerts', 'Permission Denied');
      return;
    }

    this.trackingService.resolveAlert(alert.id!)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          alert.resolved = true;
          alert.resolvedAt_date = new Date();

          if (this.currentTracking) {
            const trackingAlert = this.currentTracking.alerts?.find(a => a.id === alert.id);
            if (trackingAlert) {
              trackingAlert.resolved = true;
              trackingAlert.resolvedAt_date = new Date();
            }
          }

          this.toastService.success('Alert marked as resolved', 'Success');
          this.loadWidgetData();
        },
        error: (error) => {
          console.error('Failed to resolve alert:', error);
          this.toastService.error('Failed to resolve alert', 'Error');
        }
      });
  }

  // ===========================
  // Create Tracking - ✅ BACKEND INTEGRATED
  // ===========================
  private finalizeCreation(): void {
    const formValue = this.trackingForm.value;

    // Build notification channels
    const channels: NotificationChannel[] = [];
    if (formValue.notifyInApp) channels.push('IN_APP');
    if (formValue.notifyEmail) channels.push('EMAIL');
    if (formValue.notifyWhatsapp) channels.push('WHATSAPP');
    if (formValue.notifySMS) channels.push('SMS');

    const userLocations = this.authService?.getCurrentUser()?.locations ?? [];
    const primaryCode = userLocations[0] ?? '';

    const containerLoadDate = formValue.containerLoadDatetime
      ? new Date(formValue.containerLoadDatetime).toISOString()
      : new Date().toISOString();

    const originPort = this.buildPortRequest(formValue.originPortNumber);
    const destinationPort = this.buildPortRequest(formValue.destinationPortNumber);
    const hasPortAddedManually =
      (originPort && originPort.portNumber === '') ||
      (destinationPort && destinationPort.portNumber === '');

    const request: CreateTrackingRequest = {
      trackingNumber: formValue.trackingId,
      carrierId: this.selectedCarrier!.id!,
      description: formValue.description || undefined,
      originPort: originPort as PortRequest,
      destinationPort: destinationPort as PortRequest,
      // ✅ FIX: Ensure string type
      primaryLocationId: Utils.locationIdFromCode(primaryCode, this.locations) || '',
      locationIds: Utils.locationIdsFromCodes(userLocations, this.locations),
      containerLoadDatetime: containerLoadDate,
      config: {
        maxDurationDays: formValue.maxDurationDays,
        checkFrequency: formValue.checkFrequency,
        checkSchedule: this.getCheckSchedule(formValue.checkFrequency),
        notifications: {
          channels: channels,
          emails: this.notificationEmails.length > 0 ? this.notificationEmails : undefined,
          phones: this.notificationPhones.length > 0 ? this.notificationPhones : undefined,
          whatsappNumbers: this.notificationWhatsappNumbers.length > 0
            ? this.notificationWhatsappNumbers
            : undefined,
          triggers: {
            statusChange: formValue.triggerStatusChange,
            etaImminent: formValue.triggerEtaImminent,
            delays: formValue.triggerDelays,
            allUpdates: formValue.triggerAllUpdates
          }
        }
      }
    };

    this.creationStatus = 'creating';
    this.creationProgress = 90;
    this.creationStatusMessage = 'Creating tracking...';

    this.trackingService.createTracking(request)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (tracking) => {
          this.creationStatus = 'completed';
          this.creationProgress = 100;
          this.creationStatusMessage = 'Tracking created successfully!';
          this.toastService.success('Tracking created successfully', 'Success');

          setTimeout(() => {
            this.trackingModal.close();
            this.resetTrackingModal();
            this.loadTrackings();
            this.loadStats();

            if (hasPortAddedManually) {
              this.enumsService.reloadPorts();
            }
          }, 2000);
        },
        error: (error) => {
          this.creationStatus = 'error';
          this.creationProgress = 0;
          this.creationStatusMessage =
            error.error?.message || 'Failed to create tracking. Please try again.';
          this.toastService.error(
            error.error?.message || 'Failed to create tracking',
            'Error'
          );

          setTimeout(() => {
            this.creationStatus = 'idle';
            this.currentWizardStep = 2;
          }, 3000);
        }
      });
  }

  private buildPortRequest(portNumberOrCustomValue: string): PortRequest | undefined {
    if (!portNumberOrCustomValue) return undefined;

    // ✅ Check if it's a custom value
    if (portNumberOrCustomValue.startsWith('custom_')) {
      const customOption = this.portSelectOptions.find(
        opt => opt.value === portNumberOrCustomValue && opt.isCustom
      );

      if (customOption && customOption.data?.portName) {
        return {
          portNumber: '', // Empty for custom
          portName: customOption.data.portName,
          countryCode: undefined,
          countryName: undefined,
          latitude: undefined,
          longitude: undefined
        };
      }
    }

    // ✅ Normal port from database
    const port = this.ports.find(p => p.portNumber === portNumberOrCustomValue);
    if (!port) return undefined;

    return {
      portNumber: port.portNumber!,
      portName: port.portName || '',
      countryCode: port.countryCode,
      countryName: port.countryName,
      latitude: port.latitude,
      longitude: port.longitude
    };
  }
  // ===========================
  // Bulk Actions - ✅ BACKEND INTEGRATED
  // ===========================

  async executeBulkAction(): Promise<void> {
    const action = this.bulkActionForm.value.action;
    const selectedTrackingIds = Array.from(this.currentSelectedTrackings);

    if (selectedTrackingIds.length === 0) {
      this.toastService.warning('No trackings selected', 'Warning');
      return;
    }

    try {
      switch (action) {
        case 'pause':
          const pauseReason = this.bulkActionForm.value.pauseReason || 'Bulk pause action';
          const pauseResult = await firstValueFrom(
            this.trackingService.bulkUpdateTrackings(selectedTrackingIds, {
              systemState: 'TRACKING_PAUSED' as TrackingSystemState,
              pauseReason: pauseReason
            })
          );
          this.toastService.success(
            `${pauseResult.success} tracking(s) paused successfully`,
            'Success'
          );
          break;

        case 'resume':
          const resumeResult = await firstValueFrom(
            this.trackingService.bulkUpdateTrackings(selectedTrackingIds, {
              systemState: 'TRACKING_ACTIVE' as TrackingSystemState,
              pauseReason: undefined
            })
          );
          this.toastService.success(
            `${resumeResult.success} tracking(s) resumed successfully`,
            'Success'
          );
          break;

        case 'delete':
          const deleteResult = await firstValueFrom(
            this.trackingService.bulkDeleteTrackings(selectedTrackingIds)
          );
          this.toastService.success(
            `${deleteResult.success} tracking(s) deleted successfully`,
            'Success'
          );
          break;

        default:
          this.toastService.warning('Unknown action', 'Warning');
          return;
      }

      this.bulkActionModal.close();
      this.currentSelectedTrackings.clear();
      this.bulkActionForm.reset();
      this.loadTrackings();
      this.loadStats();
    } catch (error) {
      console.error('Bulk action failed:', error);
      this.toastService.error('Failed to execute bulk action', 'Error');
    }
  }
  // ===========================
  // Table & Cards View Methods (mantieni uguali)
  // ===========================

  private updateTrackingInList(updated: Tracking): void {
    const index = this.allTrackings.findIndex(t => t.id === updated.id);
    if (index !== -1) {
      this.allTrackings[index] = updated;
    }

    if (this.currentTracking?.id === updated.id) {
      this.currentTracking = updated;
    }

    if (this.viewMode === 'table') {
      this.applyTableFilters();
    } else {
      this.applyCardsFilters();
    }

    this.loadWidgetData();
    this.loadStats();
  }

  onTableSearchChange(value: string): void {
    this.tableView.searchSubject.next(value);
  }

  applyTableFilters(): void {
    let filtered = [...this.allTrackings];

    if (this.tableView.filters.search) {
      const search = this.tableView.filters.search.toLowerCase();
      filtered = filtered.filter(t =>
        t.trackingId.toLowerCase().includes(search) ||
        t.carrierName.toLowerCase().includes(search) ||
        t.description?.toLowerCase().includes(search)
      );
    }

    if (this.tableView.filters.carrierId && this.tableView.filters.carrierId !== 'all') {
      filtered = filtered.filter(t => t.carrierId === this.tableView.filters.carrierId);
    }

    if (this.tableView.filters.status && this.tableView.filters.status !== 'all') {
      filtered = filtered.filter(t => t.status === this.tableView.filters.status);
    }

    filtered.sort((a, b) => {
      const aVal = this.getTableSortValue(a, this.tableView.sortColumn);
      const bVal = this.getTableSortValue(b, this.tableView.sortColumn);
      const direction = this.tableView.sortDirection === 'asc' ? 1 : -1;

      if (aVal < bVal) return -1 * direction;
      if (aVal > bVal) return 1 * direction;
      return 0;
    });

    this.tableView.totalTrackings = filtered.length;

    const start = (this.tableView.currentPage - 1) * this.tableView.pageSize;
    const end = start + this.tableView.pageSize;
    this.tableView.paginatedTrackings = filtered.slice(start, end);

    this.updateTableAppliedFilters();
  }

  // ==================== SORT TABLE - CORRETTO ====================
  sortTable(column: string): void {
    if (this.tableView.sortColumn === column) {
      this.tableView.sortDirection = this.tableView.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.tableView.sortColumn = column;
      this.tableView.sortDirection = 'asc';
    }
    this.applyTableFilters();
  }

  // ==================== GET TABLE SORT CLASS ====================
  getTableSortClass(column: string): string {
    if (this.tableView.sortColumn !== column) return 'sortable';
    return this.tableView.sortDirection === 'asc' ? 'sortable sorted-asc' : 'sortable sorted-desc';
  }

  // ==================== GET TABLE SORT VALUE - CORRETTO ====================
  private getTableSortValue(tracking: Tracking, column: string): any {
    switch (column) {
      case 'trackingId':
        return tracking.trackingId;
      case 'currentETA':
        return tracking.currentEta ? new Date(tracking.currentEta).getTime() : 0;
      case 'status':
        return tracking.status;
      case 'createdAt':
        return tracking.createdAt_date ? tracking.createdAt_date.getTime() : 0;
      default:
        return '';
    }
  }

  onTablePageSizeChange(pageSize: number): void {
    this.tableView.pageSize = pageSize;
    this.tableView.currentPage = 1;
    this.applyTableFilters();
  }

  onTablePageChange(page: number): void {
    this.tableView.currentPage = page;
    this.applyTableFilters();
  }

  get totalPages(): number {
    return Math.ceil(this.tableView.totalTrackings / this.tableView.pageSize);
  }

  toggleAllTableTrackings(): void {
    if (this.tableView.selectedTrackings.size === this.tableView.paginatedTrackings.length) {
      this.tableView.selectedTrackings.clear();
    } else {
      this.tableView.paginatedTrackings.forEach((t:any )=> this.tableView.selectedTrackings.add(t.id));
    }
  }

  toggleTableTrackingSelection(id: string): void {
    if (this.tableView.selectedTrackings.has(id)) {
      this.tableView.selectedTrackings.delete(id);
    } else {
      this.tableView.selectedTrackings.add(id);
    }
  }

  resetTableFilters(): void {
    this.loadingClearFilters = true;
    this.tableView.filters = {
      search: '',
      carrierId: 'all',
      status: 'all'
    };
    this.tableView.currentPage = 1;
    this.tableView.selectedTrackings.clear();

    setTimeout(() => {
      this.applyTableFilters();
      this.loadingClearFilters = false;
    }, 300);
  }

  removeTableFilter(key: string): void {
    switch (key) {
      case 'search':
        this.tableView.filters.search = '';
        break;
      case 'carrierId':
        this.tableView.filters.carrierId = 'all';
        break;
      case 'status':
        this.tableView.filters.status = 'all';
        break;
    }
    this.applyTableFilters();
  }

  private updateTableAppliedFilters(): void {
    this.tableView.appliedFilters = [];

    if (this.tableView.filters.search) {
      this.tableView.appliedFilters.push({
        key: 'search',
        label: `Search: "${this.tableView.filters.search}"`,
        value: this.tableView.filters.search
      });
    }

    if (this.tableView.filters.carrierId && this.tableView.filters.carrierId !== 'all') {
      const carrier = this.carriers.find(c => c.id === this.tableView.filters.carrierId);
      this.tableView.appliedFilters.push({
        key: 'carrierId',
        label: `Carrier: ${carrier?.name || 'Unknown'}`,
        value: this.tableView.filters.carrierId
      });
    }

    if (this.tableView.filters.status && this.tableView.filters.status !== 'all') {
      this.tableView.appliedFilters.push({
        key: 'status',
        label: `Status: ${this.tableView.filters.status}`,
        value: this.tableView.filters.status
      });
    }
  }

  // Cards View Methods (simili alla tabella, mantieni la stessa logica)
  onCardsSearchChange(value: string): void {
    this.cardsView.searchSubject.next(value);
  }

  applyCardsFilters(): void {
    let filtered = [...this.allTrackings];

    if (this.cardsView.filters.search) {
      const search = this.cardsView.filters.search.toLowerCase();
      filtered = filtered.filter(t =>
        t.trackingId.toLowerCase().includes(search) ||
        t.carrierName.toLowerCase().includes(search) ||
        t.description?.toLowerCase().includes(search)
      );
    }

    if (this.cardsView.filters.carrierId && this.cardsView.filters.carrierId !== 'all') {
      filtered = filtered.filter(t => t.carrierId === this.cardsView.filters.carrierId);
    }

    if (this.cardsView.filters.status && this.cardsView.filters.status !== 'all') {
      filtered = filtered.filter(t => t.status === this.cardsView.filters.status);
    }

    this.cardsView.totalTrackings = filtered.length;
    this.cardsView.currentLoadedCount = Math.min(this.cardsView.pageSize, filtered.length);
    this.cardsView.hasMoreToLoad = filtered.length > this.cardsView.pageSize;

    const initialTrackings = filtered.slice(0, this.cardsView.pageSize);
    this.cardsView.displayedTrackings$.next(initialTrackings);

    this.updateCardsAppliedFilters();
  }

  applyCardsFiltersClick(): void {
    this.loading = true;
    this.resetCardsScroll();
    this.applyCardsFilters();
    setTimeout(() => this.loading = false, 500);
  }

  applyTableFiltersClick(): void {
    this.loading = true;
    this.tableView.currentPage = 1;
    this.applyTableFilters();
    setTimeout(() => this.loading = false, 500);
  }

  loadMoreCards(): void {
    if (this.cardsView.isLoadingMore || !this.cardsView.hasMoreToLoad) {
      return;
    }

    this.cardsView.isLoadingMore = true;

    setTimeout(() => {
      let filtered = [...this.allTrackings];

      if (this.cardsView.filters.search) {
        const search = this.cardsView.filters.search.toLowerCase();
        filtered = filtered.filter(t =>
          t.trackingId.toLowerCase().includes(search) ||
          t.carrierName.toLowerCase().includes(search) ||
          t.description?.toLowerCase().includes(search)
        );
      }

      if (this.cardsView.filters.carrierId && this.cardsView.filters.carrierId !== 'all') {
        filtered = filtered.filter(t => t.carrierId === this.cardsView.filters.carrierId);
      }

      if (this.cardsView.filters.status && this.cardsView.filters.status !== 'all') {
        filtered = filtered.filter(t => t.status === this.cardsView.filters.status);
      }

      const newLoadCount = this.cardsView.currentLoadedCount + this.cardsView.pageSize;
      const moreTrackings = filtered.slice(0, newLoadCount);

      this.cardsView.currentLoadedCount = newLoadCount;
      this.cardsView.hasMoreToLoad = newLoadCount < filtered.length;
      this.cardsView.displayedTrackings$.next(moreTrackings);
      this.cardsView.isLoadingMore = false;
    }, 500);
  }

  private resetCardsScroll(): void {
    this.cardsView.currentLoadedCount = 0;
    this.cardsView.hasMoreToLoad = true;
  }

  toggleCardsTrackingSelection(id: string): void {
    if (this.cardsView.selectedTrackings.has(id)) {
      this.cardsView.selectedTrackings.delete(id);
    } else {
      this.cardsView.selectedTrackings.add(id);
    }
  }

  resetCardsFilters(): void {
    this.loadingClearFilters = true;
    this.cardsView.filters = {
      search: '',
      carrierId: 'all',
      status: 'all'
    };
    this.cardsView.selectedTrackings.clear();

    setTimeout(() => {
      this.resetCardsScroll();
      this.applyCardsFilters();
      this.loadingClearFilters = false;
    }, 300);
  }

  removeCardsFilter(key: string): void {
    switch (key) {
      case 'search':
        this.cardsView.filters.search = '';
        break;
      case 'carrierId':
        this.cardsView.filters.carrierId = 'all';
        break;
      case 'status':
        this.cardsView.filters.status = 'all';
        break;
    }
    this.resetCardsScroll();
    this.applyCardsFilters();
  }

  private updateCardsAppliedFilters(): void {
    this.cardsView.appliedFilters = [];

    if (this.cardsView.filters.search) {
      this.cardsView.appliedFilters.push({
        key: 'search',
        label: `Search: "${this.cardsView.filters.search}"`,
        value: this.cardsView.filters.search
      });
    }

    if (this.cardsView.filters.carrierId && this.cardsView.filters.carrierId !== 'all') {
      const carrier = this.carriers.find(c => c.id === this.cardsView.filters.carrierId);
      this.cardsView.appliedFilters.push({
        key: 'carrierId',
        label: `Carrier: ${carrier?.name || 'Unknown'}`,
        value: this.cardsView.filters.carrierId
      });
    }

    if (this.cardsView.filters.status && this.cardsView.filters.status !== 'all') {
      this.cardsView.appliedFilters.push({
        key: 'status',
        label: `Status: ${this.cardsView.filters.status}`,
        value: this.cardsView.filters.status
      });
    }
  }

  // ===========================
  // Filter Helper Methods
  // ===========================

  get currentFilters(): TrackingFilters {
    return this.viewMode === 'table' ? this.tableView.filters : this.cardsView.filters;
  }

  get currentAppliedFilters(): AppliedFilter[] {
    return this.viewMode === 'table' ? this.tableView.appliedFilters : this.cardsView.appliedFilters;
  }

  get currentSelectedTrackings(): Set<string> {
    return this.viewMode === 'table' ? this.tableView.selectedTrackings : this.cardsView.selectedTrackings;
  }

  toggleFilters(): void {
    this.showFilters = !this.showFilters;
  }

  // ===========================
  // Wizard & Modal Methods (mantieni uguali)
  // ===========================

  openTrackingModal(): void {
    this.resetTrackingModal();
    this.trackingModal.open();
  }

  private resetTrackingModal(): void {
    this.currentWizardStep = 1;
    this.wizardSteps.forEach(step => step.completed = false);
    this.selectedCarrier = null;
    this.selectedCarrierRequested = false;
    this.showCarrierError = false;

    this.trackingForm.reset({
      maxDurationDays: 60,
      checkFrequency: 2,
      notifyInApp: true,
      notifyEmail: false,
      notifyWhatsapp: false,
      notifySMS: false,
      triggerStatusChange: true,
      triggerEtaImminent: true,
      triggerDelays: true,
      triggerAllUpdates: false
    });

    this.notificationEmails = [];
    this.notificationPhones = [];
    this.notificationWhatsappNumbers = [];
    this.creationStatus = 'idle';
    this.creationProgress = 0;
    this.creationStatusMessage = '';
  }

  nextWizardStep(): void {
    if (this.currentWizardStep === 1 && !this.selectedCarrier && !this.selectedCarrierRequested) {
      this.showCarrierError = true;
      return;
    }

    this.showCarrierError = false;

    if (this.currentWizardStep === 2) {
      const trackingIdControl = this.trackingForm.get('trackingId');
      if (!trackingIdControl?.value) {
        trackingIdControl?.markAsTouched();
        trackingIdControl?.setErrors({ required: true });
        return;
      }

      if (this.selectedCarrier && !this.validateTrackingIdFormat(trackingIdControl.value, this.selectedCarrier.id!)) {
        trackingIdControl?.setErrors({ invalidFormat: true });
        return;
      }

      if (this.trackingForm.get('trackingId')?.invalid) {
        this.trackingForm.markAllAsTouched();
        return;
      }
    }

    if (this.currentWizardStep === 3) {
      const hasChannel = this.notificationEmails.length > 0 ||
        this.notificationPhones.length > 0 ||
        this.notificationWhatsappNumbers.length > 0 ||
        this.trackingForm.get('notifyInApp')?.value;

      if (!hasChannel) {
        this.toastService.warning('Please configure at least one notification channel', 'Notification Required');
        return;
      }
    }

    this.wizardSteps[this.currentWizardStep - 1].completed = true;

    if (this.currentWizardStep < 4) {
      this.currentWizardStep = (this.currentWizardStep + 1) as 1 | 2 | 3 | 4;
    }
  }

  prevWizardStep(): void {
    if (this.currentWizardStep > 1) {
      this.currentWizardStep = (this.currentWizardStep - 1) as 1 | 2 | 3 | 4;
    }
  }

  goToWizardStep(step: number): void {
    if (step < this.currentWizardStep) {
      this.currentWizardStep = step as 1 | 2 | 3 | 4;
    }
  }

  getModalButtons(): ModalButton[] {
    const buttons: ModalButton[] = [];

    if (this.currentWizardStep === 1) {
      buttons.push({
        text: 'Close',
        type: 'secondary',
        size: 'sm',
        class: 'btn--outline',
        icon: 'x',
        closeOnClick: true
      });
    } else {
      if (this.creationStatus !== 'creating') {
        buttons.push({
          text: 'Back',
          type: 'secondary',
          size: 'sm',
          class: 'btn--outline',
          icon: 'chevron-left',
          onClick: () => this.prevWizardStep()
        });
      }
    }

    if (this.currentWizardStep < 4) {
      buttons.push({
        text: 'Next',
        type: 'primary',
        size: 'sm',
        class: 'btn--outline',
        icon: 'chevron-right',
        iconPosition: 'right',
        onClick: () => this.nextWizardStep()
      });
    } else {
      if (this.creationStatus === 'idle') {
        buttons.push({
          text: 'Start Tracking',
          type: 'primary',
          size: 'sm',
          class: 'btn--outline',
          icon: 'play',
          disabled: this.trackingForm.invalid,
          onClick: () => this.createTracking()
        });
      }
    }

    return buttons;
  }

  private validateTrackingIdFormat(trackingId: string, carrierId: string): boolean {
    const formats: Record<string, RegExp> = {
      'maersk': /^[A-Z]{4}\d{7}$/,
      'msc': /^[A-Z]{4}\d{7}$/,
      'cma-cgm': /^[A-Z]{4}\d{6,7}$/,
      'cosco': /^[A-Z]{4}\d{7}$/,
      'hapag-lloyd': /^[A-Z]{4}\d{7}$/
    };

    const format = formats[carrierId];
    return format ? format.test(trackingId) : true;
  }

  getTrackingIdError(): string {
    const field = this.trackingForm.get('trackingId');
    if (!field || !field.errors || !field.touched) {
      return '';
    }

    if (field.errors['required']) {
      return 'Tracking ID is required (min 8 characters)';
    }

    if (field.errors['minlength']) {
      return 'Tracking ID must be at least 8 characters';
    }

    if (field.errors['invalidFormat']) {
      return `Invalid format for ${this.selectedCarrier?.name}. Expected format: 4 letters + 7 digits (e.g., MAEU1234567)`;
    }

    return 'Invalid tracking ID';
  }

  // ===========================
  // Carrier Selection Methods (mantieni uguali)
  // ===========================

  selectCarrier(carrier: Carrier): void {
    this.selectedCarrier = carrier;
    this.selectedCarrierRequested = false;
    this.showCarrierError = false;
    this.nextWizardStep();
  }

  openCarrierRequest(): void {
    this.carrierRequestForm.reset();
    this.carrierRequestModal.open();
  }

  submitCarrierRequest(): void {
    if (this.carrierRequestForm.invalid) {
      this.carrierRequestForm.markAllAsTouched();
      return;
    }

    const request = this.carrierRequestForm.value;

    setTimeout(() => {
      this.selectedCarrierRequested = true;
      this.selectedCarrier = {
        id: 'pending-' + Date.now(),
        name: request.name,
        code: 'PENDING',
        apiEnabled: false,
        supportedTypes: ['CONTAINER'],
        logo: '/assets/images/carriers/default-carrier.png'
      };

      this.carrierRequestModal.close();
      this.toastService.success('Carrier request submitted successfully', 'Success');
    }, 500);
  }

  getCarrierRequestModalButtons(): ModalButton[] {
    return [
      {
        text: 'Cancel',
        type: 'secondary',
        size: 'sm',
        class: 'btn--outline',
        closeOnClick: true
      },
      {
        text: 'Submit Request',
        type: 'primary',
        size: 'sm',
        icon: 'send',
        onClick: () => this.submitCarrierRequest()
      }
    ];
  }

  getCarrierLogo(carrierId: string): string {
    const carrier = this.carriers.find(c => c.id === carrierId);
    return carrier?.logo || '/assets/images/carriers/default-carrier.png';
  }

  // ===========================
  // Notification Management Methods (mantieni uguali)
  // ===========================

  addEmail(): void {
    const email = this.tempEmail.trim();
    if (email && this.isValidEmail(email) && !this.notificationEmails.includes(email)) {
      this.notificationEmails.push(email);
      this.tempEmail = '';
    }
  }

  removeEmail(email: string): void {
    this.notificationEmails = this.notificationEmails.filter(e => e !== email);
  }

  addPhone(): void {
    const phone = this.tempPhone.trim();
    if (phone && !this.notificationPhones.includes(phone)) {
      this.notificationPhones.push(phone);
      this.tempPhone = '';
    }
  }

  removePhone(phone: string): void {
    this.notificationPhones = this.notificationPhones.filter(p => p !== phone);
  }

  addWhatsapp(): void {
    const number = this.tempWhatsapp.trim();
    if (number && !this.notificationWhatsappNumbers.includes(number)) {
      this.notificationWhatsappNumbers.push(number);
      this.tempWhatsapp = '';
    }
  }

  removeWhatsapp(number: string): void {
    this.notificationWhatsappNumbers = this.notificationWhatsappNumbers.filter(n => n !== number);
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.trackingForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  // ===========================
  // Create Tracking Methods
  // ===========================

  createTracking(): void {
    if (this.trackingForm.invalid || !this.selectedCarrier) {
      return;
    }

    this.creationStatus = 'creating';
    this.creationProgress = 0;
    this.creationStatusMessage = 'Initializing tracking...';

    const progressSteps = [
      { progress: 20, message: 'Validating tracking number...' },
      { progress: 40, message: 'Connecting to carrier API...' },
      { progress: 60, message: 'Fetching initial data...' },
      { progress: 80, message: 'Setting up notifications...' },
      { progress: 100, message: 'Tracking created successfully!' }
    ];

    let stepIndex = 0;
    const progressInterval = setInterval(() => {
      if (stepIndex < progressSteps.length) {
        this.creationProgress = progressSteps[stepIndex].progress;
        this.creationStatusMessage = progressSteps[stepIndex].message;
        stepIndex++;
      } else {
        clearInterval(progressInterval);
        this.finalizeCreation();
      }
    }, 800);
  }

  private getCheckSchedule(frequency: number): string[] {
    const schedules: { [key: number]: string[] } = {
      2: ['09:00', '18:00'],
      3: ['08:00', '14:00', '20:00']
    };
    return schedules[frequency] || ['09:00', '18:00'];
  }

  // ===========================
  // Config & Notification Editing Initialization
  // ===========================
startEditConfig(): void {
  if (!this.currentTracking) return;

  if (!this.authService.hasPermission('track_container', 'edit')) {
    this.toastService.error('You do not have permission to edit tracking configuration', 'Permission Denied');
    return;
  }

  this.editingConfig = true;

  const config = this.currentTracking.config as any;

  // ✅ UPDATED: Get ports from unified progress object
  const originPortNumber = this.currentTracking.progress?.originPort?.portNumber || 
                          this.currentTracking.originPort?.portNumber || '';
  const destinationPortNumber = this.currentTracking.progress?.destinationPort?.portNumber || 
                               this.currentTracking.destinationPort?.portNumber || '';

  // ✅ UPDATED: Get container load date from unified progress
  const containerLoadDate = this.currentTracking.progress?.containerLoadDatetime 
    ? new Date(this.currentTracking.progress.containerLoadDatetime)
    : (this.currentTracking.containerLoadDatetime_date || new Date());

  this.configForm = this.fb.group({
    description: [this.currentTracking.description || '', []],
    containerLoadDatetime: [containerLoadDate, [Validators.required]],
    originPortNumber: [originPortNumber, []],
    destinationPortNumber: [destinationPortNumber, []],
    maxDurationDays: [
      config?.maxDurationDays || 60,
      [Validators.required, Validators.min(7), Validators.max(180)]
    ],
    checkFrequency: [
      config?.checkFrequency || 2,
      [Validators.required, Validators.min(1), Validators.max(5)]
    ]
  });
}
  cancelEditConfig(): void {
    this.editingConfig = false;
    this.configForm = undefined;
  }

  saveConfig(): void {
    if (!this.configForm || this.configForm.invalid || !this.currentTracking || !this.currentTracking.id) {
      return;
    }

    this.loadingSavingTrackSettings = true;
    const values = this.configForm.value;

    const originPort = this.buildPortRequest(values.originPortNumber);
    const destinationPort = this.buildPortRequest(values.destinationPortNumber);
    const hasPortAddedManually =
      (originPort && originPort.portNumber === '') ||
      (destinationPort && destinationPort.portNumber === '');

    const updates: UpdateTrackingRequest = {
      description: values.description || undefined,
      originPort: originPort,
      destinationPort: destinationPort,
      containerLoadDatetime: values.containerLoadDatetime
        ? new Date(values.containerLoadDatetime).toISOString()
        : undefined,
      config: {
        maxDurationDays: values.maxDurationDays,
        checkFrequency: values.checkFrequency,
        checkSchedule: this.getCheckSchedule(values.checkFrequency),
        notifications: this.currentTracking?.config?.['notifications'] || {}
      }
    };

    this.trackingService.updateTracking(this.currentTracking.id, updates)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updated) => {
          this.currentTracking = updated;
          this.updateTrackingInList(updated);
          this.editingConfig = false;
          this.configForm = undefined;
          this.toastService.success('Configuration updated successfully', 'Success');
          this.loadingSavingTrackSettings = false;

          if (hasPortAddedManually) {
            this.enumsService.reloadPorts();
          }
        },
        error: (error) => {
          console.error('Failed to update config:', error);
          this.toastService.error('Failed to update configuration', 'Error');
          this.loadingSavingTrackSettings = false;
        }
      });
  }

  getPortLabel(portNumber: string): string {
    const option = this.portSelectOptions.find(opt => opt.value === portNumber);
    return option?.label || portNumber;
  }
  startEditNotifications(): void {
    if (!this.currentTracking) return;

    if (!this.authService.hasPermission('track_container', 'edit')) {
      this.toastService.error('You do not have permission to edit notifications', 'Permission Denied');
      return;
    }

    this.editingNotifications = true;
    const config = this.currentTracking.config as any;
    const notifications = config?.notifications || {};

    // ✅ Create form
    this.notificationForm = this.fb.group({
      notifyInApp: [notifications.channels?.includes('IN_APP') ?? true],
      notifyEmail: [notifications.channels?.includes('EMAIL') ?? false],
      notifyWhatsapp: [notifications.channels?.includes('WHATSAPP') ?? false],
      notifySMS: [notifications.channels?.includes('SMS') ?? false],
      triggerStatusChange: [notifications.triggers?.statusChange ?? true],
      triggerEtaImminent: [notifications.triggers?.etaImminent ?? true],
      triggerDelays: [notifications.triggers?.delays ?? true],
      triggerAllUpdates: [notifications.triggers?.allUpdates ?? false]
    });

    // ✅ FIX: Properly load contacts (create NEW arrays, don't reference)
    this.notificationEmails = Array.isArray(notifications.emails)
      ? [...notifications.emails]
      : [];
    this.notificationPhones = Array.isArray(notifications.phones)
      ? [...notifications.phones]
      : [];
    this.notificationWhatsappNumbers = Array.isArray(notifications.whatsappNumbers)
      ? [...notifications.whatsappNumbers]
      : [];

    // Clear temp fields
    this.tempEmail = '';
    this.tempPhone = '';
    this.tempWhatsapp = '';
  }

  cancelEditNotifications(): void {
    this.editingNotifications = false;
    this.notificationForm = undefined;

    // Clear contacts
    this.notificationEmails = [];
    this.notificationPhones = [];
    this.notificationWhatsappNumbers = [];
    this.tempEmail = '';
    this.tempPhone = '';
    this.tempWhatsapp = '';
  }

  saveNotifications(): void {
    if (!this.notificationForm || this.notificationForm.invalid || !this.currentTracking || !this.currentTracking.id) {
      return;
    }

    this.loadingSavingNotification = true;
    const formValue = this.notificationForm.value;

    const channels: NotificationChannel[] = [];
    if (formValue.notifyInApp) channels.push('IN_APP');
    if (formValue.notifyEmail) channels.push('EMAIL');
    if (formValue.notifyWhatsapp) channels.push('WHATSAPP');
    if (formValue.notifySMS) channels.push('SMS');

    if (channels.length === 0) {
      this.toastService.warning('Please enable at least one notification channel', 'Validation Error');
      this.loadingSavingNotification = false;
      return;
    }

    const updates: UpdateTrackingRequest = {
      config: {
        ...(this.currentTracking.config as any),
        notifications: {
          channels: channels,
          emails: this.notificationEmails.length > 0 ? this.notificationEmails : undefined,
          phones: this.notificationPhones.length > 0 ? this.notificationPhones : undefined,
          whatsappNumbers: this.notificationWhatsappNumbers.length > 0 ? this.notificationWhatsappNumbers : undefined,
          triggers: {
            statusChange: formValue.triggerStatusChange,
            etaImminent: formValue.triggerEtaImminent,
            delays: formValue.triggerDelays,
            allUpdates: formValue.triggerAllUpdates
          }
        }
      }
    };

    this.trackingService.updateTracking(this.currentTracking.id, updates)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updated) => {
          this.currentTracking = updated;
          this.updateTrackingInList(updated);
          this.editingNotifications = false;
          this.notificationForm = undefined;
          this.notificationEmails = [];
          this.notificationPhones = [];
          this.notificationWhatsappNumbers = [];
          this.toastService.success('Notification settings updated successfully', 'Success');
          this.loadingSavingNotification = false;
        },
        error: (error) => {
          console.error('Failed to update notifications:', error);
          this.toastService.error('Failed to update notification settings', 'Error');
          this.loadingSavingNotification = false;
        }
      });
  }

  // ===========================
  // Drawer Helper Methods
  // ===========================

  closeDetailsDrawer(): void {
    this.trackingDrawer?.close();
    this.currentTracking = null;
  }

  onDrawerClosed(): void {
    this.currentTracking = null;
    this.editingConfig = false;
    this.editingNotifications = false;
  }

  getDrawerButtons(): ModalButton[] {
    if (!this.currentTracking) return [];

    const buttons: ModalButton[] = [];
    const canEdit = this.authService.hasPermission('track_container', 'edit');
    const canDelete = this.authService.hasPermission('track_container', 'delete');

    if (canEdit) {
      if (this.currentTracking.status === 'ACTIVE' ||
        this.currentTracking.systemState === 'TRACKING_ACTIVE') {
        buttons.push({
          text: 'Pause',
          type: 'warning',
          size: 'sm',
          icon: 'pause',
          class: 'btn--outline',
          onClick: () => this.pauseTracking(this.currentTracking!)
        });
      }

      if (this.currentTracking.status === 'PAUSED' ||
        this.currentTracking.systemState === 'TRACKING_PAUSED') {
        buttons.push({
          text: 'Resume',
          type: 'success',
          size: 'sm',
          icon: 'play',
          class: 'btn--outline',
          onClick: () => this.resumeTracking(this.currentTracking!)
        });
      }
    }

    if (canDelete) {
      buttons.push({
        text: 'Delete',
        type: 'danger',
        size: 'sm',
        icon: 'trash-2',
        class: 'btn--outline',
        onClick: () => this.deleteTracking(this.currentTracking!)
      });
    }

    return buttons;
  }

  getUnresolvedAlerts(): TrackingAlert[] {
    if (!this.currentTracking || !this.currentTracking.alerts) {
      return [];
    }
    return this.currentTracking.alerts.filter(alert => !alert.resolved);
  }

  getCarrierRawEvents(): CarrierRawEvent[] {
    if (!this.currentTracking || !this.currentTracking.events) {
      return [];
    }

    return this.currentTracking.events
      .filter(event => event.carrierRawEvent) // ✅ Ora esiste
      .map(event => event.carrierRawEvent!)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  goToEventsTab(): void {
    if (this.tabGroup) {
      this.tabGroup.selectTab('events');
    }
  }

  toggleRawEventData(rawEvent: CarrierRawEvent): void {
    if (this.expandedRawEvents.has(rawEvent)) {
      this.expandedRawEvents.delete(rawEvent);
    } else {
      this.expandedRawEvents.add(rawEvent);
    }
  }

  isRawEventExpanded(rawEvent: CarrierRawEvent): boolean {
    return this.expandedRawEvents.has(rawEvent);
  }

  formatRawData(rawData: any): string {
    try {
      return JSON.stringify(rawData, null, 2);
    } catch (error) {
      return String(rawData);
    }
  }

  formatCarrierEventType(carrierEventType?: string): string {
    return TimelineUtils.formatCarrierEventType(carrierEventType);
  }

  // ===========================
  // Alert Methods
  // ===========================

  openAlertDetail(alert: TrackingAlert): void {
    this.selectedAlert = alert;
    const isMobile = window.innerWidth < 768;

    if (isMobile) {
      this.openAlertBottomSheet(alert);
    } else {
      this.alertDetailModal.open();
    }
  }

  private async openAlertBottomSheet(alert: TrackingAlert): Promise<void> {
    const tracking = await this.loadTrackingForAlert(alert);

    if (tracking) {
      this.alertBottomSheet.alert = alert;
      this.alertBottomSheet.tracking = tracking;
      this.alertBottomSheet.open();
    } else {
      this.toastService.error('Could not load tracking details', 'Error');
    }
  }

  private async loadTrackingForAlert(alert: TrackingAlert): Promise<Tracking | null> {
    // ✅ Guard clause
    if (!alert.trackingId) {
      return null;
    }

    const existing = this.allTrackings.find(t => t.id === alert.trackingId);
    if (existing) {
      return existing;
    }

    try {
      const tracking = await firstValueFrom(
        this.trackingService.getTrackingById(alert.trackingId)
      );
      return tracking;
    } catch (error) {
      console.error('Failed to load tracking for alert:', error);
      return null;
    }
  }

  getTrackingByAlert(alert: TrackingAlert): Tracking | undefined {
    return this.allTrackings.find(t => t.id === alert.trackingId);
  }

  resolveSelectedAlert(): void {
    if (this.selectedAlert) {
      this.resolveAlert(this.selectedAlert);
      this.alertDetailModal.close();
    }
  }

  onBottomSheetResolveAlert(alert: TrackingAlert): void {
    this.resolveAlert(alert);
  }

  onBottomSheetViewTracking(tracking: Tracking): void {
    this.openTrackingDrawerFromWidget(tracking);
  }

  // ===========================
  // Panel Methods
  // ===========================

  openAlertsPanel(tab: 'alerts' | 'arriving'): void {
    this.alertsArrivingPanel.setData(
      this.widgetAlerts,
      this.widgetArrivingSoon
    );
    this.alertsArrivingPanel.open(tab);
  }

  onPanelAlertClick(alert: TrackingAlert): void {
    const isMobile = window.innerWidth < 768;

    if (!isMobile) {
      this.alertsArrivingPanel.close();
      setTimeout(() => {
        this.openAlertDetail(alert);
      }, 300);
    } else {
      this.openAlertDetail(alert);
    }
  }

  onPanelTrackingClick(tracking: Tracking): void {
    this.alertsArrivingPanel.close();
    setTimeout(() => {
      this.openTrackingDrawerFromWidget(tracking);
    }, 300);
  }

  showAllAlerts(): void {
    this.toastService.info('All alerts view not implemented yet', 'Info');
  }

  // ===========================
  // Bulk Action Modal
  // ===========================

  openBulkAction(action: 'pause' | 'resume' | 'delete'): void {
    if (this.currentSelectedTrackings.size === 0) {
      this.toastService.warning('No trackings selected', 'Warning');
      return;
    }

    if ((action === 'pause' || action === 'resume') && !this.authService.hasPermission('track_container', 'edit')) {
      this.toastService.error('You do not have permission to perform this action', 'Permission Denied');
      return;
    }

    if (action === 'delete' && !this.authService.hasPermission('track_container', 'delete')) {
      this.toastService.error('You do not have permission to delete trackings', 'Permission Denied');
      return;
    }

    this.bulkActionForm.patchValue({ action });
    this.bulkActionModal.open();
  }

  getBulkActionModalButtons(): ModalButton[] {
    const action = this.bulkActionForm?.value?.action;

    return [
      {
        text: 'Cancel',
        type: 'secondary',
        size: 'sm',
        class: 'btn--outline',
        closeOnClick: true
      },
      {
        text: action === 'delete' ? 'Delete' : action === 'pause' ? 'Pause' : 'Resume',
        type: action === 'delete' ? 'danger' : action === 'pause' ? 'warning' : 'success',
        size: 'sm',
        icon: action === 'delete' ? 'trash-2' : action === 'pause' ? 'pause' : 'play',
        onClick: () => this.executeBulkAction()
      }
    ];
  }

  // ===========================
  // Export Methods (mantieni uguali)
  // ===========================

  exportAsCSV(): void {
    this.toastService.info('Exporting as CSV...', 'Export');

    const trackingsToExport = this.viewMode === 'table'
      ? this.tableView.paginatedTrackings
      : this.allTrackings;

    const csv = this.generateCSV(trackingsToExport);
    this.downloadFile(csv, `trackings-${new Date().toISOString().split('T')[0]}.csv`, 'text/csv');
    this.toastService.success('CSV exported successfully', 'Success');
  }

  exportAsExcel(): void {
    this.toastService.info('Excel export not yet implemented', 'Info');
  }

  exportAsPDF(): void {
    this.toastService.info('PDF export not yet implemented', 'Info');
  }

  private generateCSV(trackings: Tracking[]): string {
    const headers = [
      'Tracking ID',
      'Carrier',
      'Description',
      'Origin',
      'Destination',
      'Status',
      'Current Location',
      'ETA',
      'Created At',
      'Last Update'
    ];

    const rows = trackings.map(t => [
      t.trackingId,
      t.carrierName,
      t.description || '',
      t.origin || '',
      t.destination || '',
      t.status,
      t.currentLocationDescription || '',
      t.currentETA ? new Date(t.currentETA).toLocaleDateString() : '',
      new Date(t.createdAt_date).toLocaleDateString(),
      t.lastUpdate ? new Date(t.lastUpdate).toLocaleDateString() : ''
    ]);

    return [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');
  }

  private downloadFile(content: string, filename: string, type: string): void {
    const blob = new Blob([content], { type });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(url);
  }

  // ===========================
  // Utility & Helper Methods
  // ===========================

  getProgressPercentage(tracking: Tracking): number {
    return getProgressPercentage(tracking);
  }

  formatETA(eta: Date | string | null | undefined): string {
    if (!eta) return 'N/A';

    const date = typeof eta === 'string' ? new Date(eta) : eta;
    const now = new Date();
    const diffDays = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return `${Math.abs(diffDays)}d overdue`;
    } else if (diffDays === 0) {
      return 'Today';
    } else if (diffDays === 1) {
      return 'Tomorrow';
    } else {
      return `${diffDays} days`;
    }
  }

  getVariantForAlert(severity: AlertSeverity): 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'secondary' {
    return TimelineUtils.getVariantColor(severity);
  }

  getEventIcon(eventType: EventType): string {
    return TimelineUtils.getEventIcon(eventType);
  }

  getTimelineItemClass(eventType: EventType, status?: TrackingStatus): string {
    return TimelineUtils.getTimelineItemClass(eventType, status);
  }

  trackById(index: number, item: Tracking): string {
    return item.id ?? index.toString();
  }

  getConfigValue(key: string): any {
    if (!this.currentTracking?.config) return undefined;
    return (this.currentTracking.config as any)[key];
  }

  getNotificationChannels(): string[] {
    const notifications = this.getConfigValue('notifications');
    return notifications?.channels || [];
  }

  hasNotificationChannel(channel: string): boolean {
    return this.getNotificationChannels().includes(channel);
  }

  getNotificationEmails(): string[] {
    const notifications = this.getConfigValue('notifications');
    return notifications?.emails || [];
  }
  getNotificationWhatsappNumbers(): string[] {
    const notifications = this.getConfigValue('notifications');
    return notifications?.whatsappNumbers || [];
  }

  getNotificationPhones(): string[] {
    const notifications = this.getConfigValue('notifications');
    return notifications?.phones || [];
  }

  getNotificationTrigger(trigger: string): boolean {
    const notifications = this.getConfigValue('notifications');
    return notifications?.triggers?.[trigger] || false;
  }
  // ===========================
  // Template Helper Exports
  // ===========================

  getStatusType = getStatusType;
  getStatusLabel = getStatusLabel;
  getStatusColor = getStatusColor;
  getDaysActive = getDaysActive;
  getDaysUntilExpiry = getDaysUntilExpiry;
  getDaysUntilArrival = getDaysUntilArrival;
  isEtaImminent = isEtaImminent;
  formatRelativeTime = formatRelativeTime;
  getEventTypeIcon = getEventTypeIcon;
  getAlertSeverityColor = getAlertSeverityColor;
  Math = Math;
}
