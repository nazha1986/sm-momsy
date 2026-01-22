// src/app/components/pages/audit/audit.component.ts
import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild, HostListener } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BehaviorSubject, firstValueFrom, Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';
import { 
  BadgeComponent, 
  DropdownComponent, 
  ModalComponent, 
  SkeletonComponent, 
  StatusBadgeComponent, 
  SpinnerComponent, 
  AlertComponent, 
  TagComponent 
} from '../../shared';
import { DrawerComponent } from '../../shared/drawer/drawer.component';
import { PaginationInfoComponent } from '../../shared/pagination/pagination-info.component';
import { FeatherModule } from 'angular-feather';
import { ModalButton } from '../../../services/modal.service';
import { ToastService } from '../../../services/toast.service';
import { TabGroupComponent } from '../../shared/tabs/tab-group.component';
import { TabPaneComponent } from '../../shared/tabs/tab-pane.component';
import { DropdownDividerComponent, DropdownItemComponent } from '../../shared/dropdown/dropdown-item.component';
import { TriggerDirective } from '../../shared/directives/trigger.directive';
import { LoadMoreComponent } from '../../shared/pagination/load-more.component';
import { ClientsService } from '../../../clients/clients.service';
import { EnumsService } from '../../../services/enums.service';
import { 
  AuditLogResponse, 
  AuditStatsResponse,
  EnumResponseAuditActionType,
  EnumResponseAuditCriticality,
  EnumResponseAuditResourceType
} from '../../../clients/sm';

// ============================================
// INTERFACES & TYPES
// ============================================

interface AuditFilters {
  search: string;
  action: string;
  criticality: string;
  resourceType: string;
  userId: string;
  dateFrom: string;
  dateTo: string;
}

interface AppliedFilter {
  key: string;
  label: string;
  value: string;
}

interface AuditStats {
  totalAuditLogs: number;
  last24Hours: number;
  last7Days: number;
  last30Days: number;
  criticalActionsLast7Days: number;
  failedOperationsLast7Days: number;
}

interface SelectOption {
  label: string;
  value: string;
}

@Component({
  selector: 'app-audit',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    BadgeComponent,
    StatusBadgeComponent,
    // ModalComponent,
    DrawerComponent,
    PaginationInfoComponent,
    SkeletonComponent,
    DropdownComponent,
    DropdownItemComponent,
    // DropdownDividerComponent,
    TabGroupComponent,
    TabPaneComponent,
    FeatherModule,
    SpinnerComponent,
    AlertComponent,
    TagComponent,
    // TriggerDirective,
    LoadMoreComponent
  ],
  templateUrl: './audit.component.html',
  styleUrls: ['./audit.component.scss']
})
export class AuditComponent implements OnInit, OnDestroy {
  @ViewChild('auditDrawer') auditDrawer!: DrawerComponent;

  private destroy$ = new Subject<void>();
  
  // ============================================
  // STATS
  // ============================================
  stats$ = new BehaviorSubject<AuditStats>({
    totalAuditLogs: 0,
    last24Hours: 0,
    last7Days: 0,
    last30Days: 0,
    criticalActionsLast7Days: 0,
    failedOperationsLast7Days: 0
  });

  statsResponse: AuditStatsResponse | null = null;

  // ============================================
  // TABLE VIEW - SERVER-SIDE
  // ============================================
  tableView = {
    filters: {
      search: '',
      action: 'all',
      criticality: 'all',
      resourceType: 'all',
      userId: '',
      dateFrom: '',
      dateTo: ''
    } as AuditFilters,
    appliedFilters: [] as AppliedFilter[],
    searchSubject: new Subject<string>(),
    sortColumn: 'createdAt',
    sortDirection: 'desc' as 'asc' | 'desc',
    currentPage: 1,
    pageSize: 10,
    pageSizeOptions: [5, 10, 25, 50],
    paginatedLogs: [] as AuditLogResponse[],
    totalLogs: 0,
    totalPages: 0,
    selectedLogs: new Set<string>()
  };

  // ============================================
  // CARDS VIEW - SERVER-SIDE with infinite scroll
  // ============================================
  cardsView = {
    filters: {
      search: '',
      action: 'all',
      criticality: 'all',
      resourceType: 'all',
      userId: '',
      dateFrom: '',
      dateTo: ''
    } as AuditFilters,
    appliedFilters: [] as AppliedFilter[],
    searchSubject: new Subject<string>(),
    displayedLogs$: new BehaviorSubject<AuditLogResponse[]>([]),
    pageSize: 12,
    currentPage: 0,
    isLoadingMore: false,
    hasMoreToLoad: false,
    totalLogs: 0,
    selectedLogs: new Set<string>()
  };

  // ============================================
  // UI STATE
  // ============================================
  loading = true;
  currentLog: AuditLogResponse | null = null;
  showFilters = false;
  private _viewMode: 'table' | 'cards' = 'table';
  loadingFilters = false;
  loadingClearFilters = false;
  loadingRefresh = false;
  dropdownOpen: string | null = null;

  get viewMode(): 'table' | 'cards' {
    return this._viewMode;
  }

  set viewMode(value: 'table' | 'cards') {
    if (this._viewMode !== value) {
      this._viewMode = value;
      this.loadAuditLogs();
    }
  }

  // ============================================
  // ENUM OPTIONS
  // ============================================
  actionOptions: SelectOption[] = [];
  criticalityOptions: SelectOption[] = [];
  resourceTypeOptions: SelectOption[] = [];

  constructor(
    private clientsService: ClientsService,
    private enumsService: EnumsService,
    private toastService: ToastService,
    private cdr: ChangeDetectorRef
  ) {
    this.setupSearchSubscriptions();
  }

  ngOnInit() {
    this.loadEnums();
    this.loadAuditLogs();
    this.loadStats();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ============================================
  // INFINITE SCROLL - Only for CARDS VIEW
  // ============================================
  @HostListener('window:scroll', ['$event'])
  onScroll(): void {
    if (
      this.viewMode !== 'cards' ||
      !this.cardsView.hasMoreToLoad ||
      this.cardsView.isLoadingMore ||
      this.loading
    ) {
      return;
    }

    const scrollPosition = window.pageYOffset + window.innerHeight;
    const pageHeight = document.documentElement.scrollHeight;
    const threshold = pageHeight * 0.8;

    if (scrollPosition >= threshold) {
      this.loadMoreCards();
    }
  }

  // ============================================
  // LOAD ENUMS
  // ============================================
  private loadEnums() {
    // Load Action Types
    this.enumsService.getAuditActionTypes$()
      .pipe(takeUntil(this.destroy$))
      .subscribe(actions => {
        this.actionOptions = actions.map(action => ({
          label: action.label || action.value || '',
          value: action.value || ''
        }));
      });

    // Load Criticality Levels
    this.enumsService.getAuditCriticalities$()
      .pipe(takeUntil(this.destroy$))
      .subscribe(criticalities => {
        this.criticalityOptions = criticalities.map(crit => ({
          label: crit.label || crit.value || '',
          value: crit.value || ''
        }));
      });

    // Load Resource Types
    this.enumsService.getAuditResourceTypes$()
      .pipe(takeUntil(this.destroy$))
      .subscribe(resources => {
        this.resourceTypeOptions = resources.map(res => ({
          label: res.label || res.value || '',
          value: res.value || ''
        }));
      });
  }

  // ============================================
  // SETUP SEARCH SUBSCRIPTIONS
  // ============================================
  private setupSearchSubscriptions() {
    // TABLE VIEW Search
    this.tableView.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntil(this.destroy$)
    ).subscribe(searchTerm => {
      this.tableView.filters.search = searchTerm;
      this.tableView.currentPage = 1;
      this.loadTableLogs();
    });

    // CARDS VIEW Search
    this.cardsView.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntil(this.destroy$)
    ).subscribe(searchTerm => {
      this.cardsView.filters.search = searchTerm;
      this.resetCardsView();
      this.loadCardsLogs();
    });
  }

  // ============================================
  // DATA LOADING
  // ============================================
  loadAuditLogs() {
    this.loading = true;
    this.loadingRefresh = true;

    if (this.viewMode === 'table') {
      this.loadTableLogs();
    } else {
      this.cardsView.currentPage = 0;
      this.loadCardsLogs();
    }
  }

  // ============================================
  // TABLE VIEW - SERVER-SIDE
  // ============================================
  private loadTableLogs() {
    const filters = this.tableView.filters;

    this.clientsService.getSMAppClient().audit.getAllAuditLogs(
      filters.search || undefined,
      filters.userId || undefined,
      undefined, // locationId
      filters.action !== 'all' ? (filters.action as any) : undefined,
      undefined, // actions array
      filters.criticality !== 'all' ? (filters.criticality as any) : undefined,
      undefined, // criticalities array
      filters.resourceType !== 'all' ? (filters.resourceType as any) : undefined,
      undefined, // resourceTypes array
      undefined, // entityType
      undefined, // entityId
      undefined, // ipAddress
      filters.dateFrom || undefined,
      filters.dateTo || undefined,
      this.tableView.currentPage - 1, // API uses 0-indexed
      this.tableView.pageSize,
      this.tableView.sortColumn || undefined,
      this.tableView.sortDirection?.toUpperCase() as ('ASC' | 'DESC') || undefined
    ).pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.tableView.paginatedLogs = response.content || [];
          this.tableView.totalLogs = response.totalElements || 0;
          this.tableView.totalPages = response.totalPages || 0;
          this.updateTableAppliedFilters();
          this.loading = false;
          this.loadingRefresh = false;
        },
        error: (error: any) => {
          console.error('Failed to load table audit logs:', error);
          this.toastService.error('Failed to load audit logs', 'Error');
          this.loading = false;
          this.loadingRefresh = false;
        }
      });
  }

  private updateTableAppliedFilters() {
    this.tableView.appliedFilters = [];
    
    if (this.tableView.filters.action !== 'all') {
      const actionLabel = this.actionOptions.find(a => a.value === this.tableView.filters.action)?.label || this.tableView.filters.action;
      this.tableView.appliedFilters.push({
        key: 'action',
        label: `Action: ${actionLabel}`,
        value: this.tableView.filters.action
      });
    }

    if (this.tableView.filters.criticality !== 'all') {
      const critLabel = this.criticalityOptions.find(c => c.value === this.tableView.filters.criticality)?.label || this.tableView.filters.criticality;
      this.tableView.appliedFilters.push({
        key: 'criticality',
        label: `Criticality: ${critLabel}`,
        value: this.tableView.filters.criticality
      });
    }

    if (this.tableView.filters.resourceType !== 'all') {
      const resLabel = this.resourceTypeOptions.find(r => r.value === this.tableView.filters.resourceType)?.label || this.tableView.filters.resourceType;
      this.tableView.appliedFilters.push({
        key: 'resourceType',
        label: `Resource: ${resLabel}`,
        value: this.tableView.filters.resourceType
      });
    }

    if (this.tableView.filters.dateFrom) {
      this.tableView.appliedFilters.push({
        key: 'dateFrom',
        label: `From: ${this.formatDate(this.tableView.filters.dateFrom)}`,
        value: this.tableView.filters.dateFrom
      });
    }

    if (this.tableView.filters.dateTo) {
      this.tableView.appliedFilters.push({
        key: 'dateTo',
        label: `To: ${this.formatDate(this.tableView.filters.dateTo)}`,
        value: this.tableView.filters.dateTo
      });
    }
  }

  onTableSearchChange(searchTerm: string) {
    this.tableView.searchSubject.next(searchTerm);
  }

  onTablePageChange(page: number) {
    this.tableView.currentPage = page;
    this.loadTableLogs();
  }

  onTablePageSizeChange(size: number) {
    this.tableView.pageSize = size;
    this.tableView.currentPage = 1;
    this.loadTableLogs();
  }

  sortTable(column: string) {
    if (this.tableView.sortColumn === column) {
      this.tableView.sortDirection = this.tableView.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.tableView.sortColumn = column;
      this.tableView.sortDirection = 'asc';
    }
    this.tableView.currentPage = 1;
    this.loadTableLogs();
  }

  getTableSortClass(column: string): string {
    if (this.tableView.sortColumn !== column) return 'sortable';
    return this.tableView.sortDirection === 'asc' ? 'sortable sorted-asc' : 'sortable sorted-desc';
  }

  applyTableFiltersClick() {
    this.loadingFilters = true;
    this.tableView.currentPage = 1;
    this.loadTableLogs();
    setTimeout(() => {
      this.loadingFilters = false;
    }, 300);
  }

  resetTableFilters() {
    this.loadingClearFilters = true;
    this.tableView.filters = {
      search: '',
      action: 'all',
      criticality: 'all',
      resourceType: 'all',
      userId: '',
      dateFrom: '',
      dateTo: ''
    };
    this.tableView.appliedFilters = [];
    this.tableView.currentPage = 1;
    this.loadTableLogs();
    setTimeout(() => {
      this.loadingClearFilters = false;
    }, 300);
  }

  removeTableFilter(filterKey: string) {
    if (filterKey === 'action') this.tableView.filters.action = 'all';
    else if (filterKey === 'criticality') this.tableView.filters.criticality = 'all';
    else if (filterKey === 'resourceType') this.tableView.filters.resourceType = 'all';
    else if (filterKey === 'dateFrom') this.tableView.filters.dateFrom = '';
    else if (filterKey === 'dateTo') this.tableView.filters.dateTo = '';
    
    this.applyTableFiltersClick();
  }

  toggleAllTableLogs() {
    const currentPageLogIds = this.tableView.paginatedLogs.map(l => l.id!);
    const allCurrentPageSelected = currentPageLogIds.every(id => 
      this.tableView.selectedLogs.has(id)
    );

    if (allCurrentPageSelected) {
      currentPageLogIds.forEach(id => this.tableView.selectedLogs.delete(id));
    } else {
      currentPageLogIds.forEach(id => this.tableView.selectedLogs.add(id));
    }
    
    this.cdr.detectChanges();
  }

  toggleTableLogSelection(logId: string) {
    if (this.tableView.selectedLogs.has(logId)) {
      this.tableView.selectedLogs.delete(logId);
    } else {
      this.tableView.selectedLogs.add(logId);
    }
  }

  // ============================================
  // CARDS VIEW - SERVER-SIDE with Infinite Scroll
  // ============================================
  private loadCardsLogs() {
    const filters = this.cardsView.filters;

    this.clientsService.getSMAppClient().audit.getAllAuditLogs(
      filters.search || undefined,
      filters.userId || undefined,
      undefined,
      filters.action !== 'all' ? (filters.action as any) : undefined,
      undefined,
      filters.criticality !== 'all' ? (filters.criticality as any) : undefined,
      undefined,
      filters.resourceType !== 'all' ? (filters.resourceType as any) : undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      filters.dateFrom || undefined,
      filters.dateTo || undefined,
      this.cardsView.currentPage,
      this.cardsView.pageSize,
      undefined,
      undefined
    ).pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          const newLogs = response.content || [];

          if (this.cardsView.currentPage === 0) {
            this.cardsView.displayedLogs$.next(newLogs);
          } else {
            const current = this.cardsView.displayedLogs$.value;
            this.cardsView.displayedLogs$.next([...current, ...newLogs]);
          }

          this.cardsView.totalLogs = response.totalElements || 0;

          const loadedCount = this.cardsView.displayedLogs$.value.length;
          this.cardsView.hasMoreToLoad = loadedCount < (response.totalElements || 0);

          this.updateCardsAppliedFilters();
          this.loading = false;
          this.loadingRefresh = false;
        },
        error: (error: any) => {
          console.error('Failed to load cards audit logs:', error);
          this.toastService.error('Failed to load audit logs', 'Error');
          this.loading = false;
          this.loadingRefresh = false;
          this.cardsView.isLoadingMore = false;
        }
      });
  }

  private updateCardsAppliedFilters() {
    this.cardsView.appliedFilters = [];
    
    if (this.cardsView.filters.action !== 'all') {
      const actionLabel = this.actionOptions.find(a => a.value === this.cardsView.filters.action)?.label || this.cardsView.filters.action;
      this.cardsView.appliedFilters.push({
        key: 'action',
        label: `Action: ${actionLabel}`,
        value: this.cardsView.filters.action
      });
    }

    if (this.cardsView.filters.criticality !== 'all') {
      const critLabel = this.criticalityOptions.find(c => c.value === this.cardsView.filters.criticality)?.label || this.cardsView.filters.criticality;
      this.cardsView.appliedFilters.push({
        key: 'criticality',
        label: `Criticality: ${critLabel}`,
        value: this.cardsView.filters.criticality
      });
    }

    if (this.cardsView.filters.resourceType !== 'all') {
      const resLabel = this.resourceTypeOptions.find(r => r.value === this.cardsView.filters.resourceType)?.label || this.cardsView.filters.resourceType;
      this.cardsView.appliedFilters.push({
        key: 'resourceType',
        label: `Resource: ${resLabel}`,
        value: this.cardsView.filters.resourceType
      });
    }

    if (this.cardsView.filters.dateFrom) {
      this.cardsView.appliedFilters.push({
        key: 'dateFrom',
        label: `From: ${this.formatDate(this.cardsView.filters.dateFrom)}`,
        value: this.cardsView.filters.dateFrom
      });
    }

    if (this.cardsView.filters.dateTo) {
      this.cardsView.appliedFilters.push({
        key: 'dateTo',
        label: `To: ${this.formatDate(this.cardsView.filters.dateTo)}`,
        value: this.cardsView.filters.dateTo
      });
    }
  }

  private resetCardsView() {
    this.cardsView.currentPage = 0;
    this.cardsView.hasMoreToLoad = false;
    this.cardsView.displayedLogs$.next([]);
    this.cardsView.totalLogs = 0;
  }

  onCardsSearchChange(searchTerm: string) {
    this.cardsView.searchSubject.next(searchTerm);
  }

  loadMoreCards() {
    if (!this.cardsView.hasMoreToLoad || this.cardsView.isLoadingMore) return;

    this.cardsView.isLoadingMore = true;
    this.cardsView.currentPage++;
    this.loadCardsLogs();

    setTimeout(() => {
      this.cardsView.isLoadingMore = false;
    }, 500);
  }

  applyCardsFiltersClick() {
    this.loadingFilters = true;
    this.resetCardsView();
    this.loadCardsLogs();
    setTimeout(() => {
      this.loadingFilters = false;
    }, 300);
  }

  resetCardsFilters() {
    this.loadingClearFilters = true;
    this.cardsView.filters = {
      search: '',
      action: 'all',
      criticality: 'all',
      resourceType: 'all',
      userId: '',
      dateFrom: '',
      dateTo: ''
    };
    this.cardsView.appliedFilters = [];
    this.resetCardsView();
    this.loadCardsLogs();
    setTimeout(() => {
      this.loadingClearFilters = false;
    }, 300);
  }

  removeCardsFilter(filterKey: string) {
    if (filterKey === 'action') this.cardsView.filters.action = 'all';
    else if (filterKey === 'criticality') this.cardsView.filters.criticality = 'all';
    else if (filterKey === 'resourceType') this.cardsView.filters.resourceType = 'all';
    else if (filterKey === 'dateFrom') this.cardsView.filters.dateFrom = '';
    else if (filterKey === 'dateTo') this.cardsView.filters.dateTo = '';

    this.applyCardsFiltersClick();
  }

  toggleCardsLogSelection(logId: string) {
    if (this.cardsView.selectedLogs.has(logId)) {
      this.cardsView.selectedLogs.delete(logId);
    } else {
      this.cardsView.selectedLogs.add(logId);
    }
  }

  // ============================================
  // STATS
  // ============================================
  private loadStats() {
    this.clientsService.getSMAppClient().audit.getAuditStats()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (statsResponse) => {
          this.statsResponse = statsResponse;
          
          this.stats$.next({
            totalAuditLogs: statsResponse.totalAuditLogs || 0,
            last24Hours: statsResponse.last24Hours || 0,
            last7Days: statsResponse.last7Days || 0,
            last30Days: statsResponse.last30Days || 0,
            criticalActionsLast7Days: statsResponse.criticalActionsLast7Days || 0,
            failedOperationsLast7Days: statsResponse.failedOperationsLast7Days || 0
          });
        },
        error: (error: any) => {
          console.error('Failed to load stats:', error);
        }
      });
  }

  // ============================================
  // VIEW SWITCHING
  // ============================================
  toggleFilters() {
    this.showFilters = !this.showFilters;
  }

  get currentFilters(): AuditFilters {
    if (this.viewMode === 'table') return this.tableView.filters;
    return this.cardsView.filters;
  }

  get currentAppliedFilters(): AppliedFilter[] {
    if (this.viewMode === 'table') return this.tableView.appliedFilters;
    return this.cardsView.appliedFilters;
  }

  get currentSelectedLogs(): Set<string> {
    if (this.viewMode === 'table') return this.tableView.selectedLogs;
    return this.cardsView.selectedLogs;
  }

  // ============================================
  // DRAWER
  // ============================================
  openAuditDrawer(log: AuditLogResponse) {
    this.currentLog = log;
    this.auditDrawer.open();
  }

  getButtonsDrawer(): ModalButton[] {
    return [
      {
        text: 'Close',
        type: 'secondary',
        size: 'sm',
        class: 'btn--outline',
        icon: 'x',
        isVisible: true,
        closeOnClick: true
      }
    ];
  }

  // ============================================
  // UTILITY METHODS
  // ============================================
  getActionColor(action: string): 'success' | 'primary' | 'warning' | 'danger' | 'info' | 'secondary' {
    const actionMap: { [key: string]: 'success' | 'primary' | 'warning' | 'danger' | 'info' | 'secondary' } = {
      'CREATE': 'success',
      'READ': 'info',
      'UPDATE': 'warning',
      'DELETE': 'danger',
      'LOGIN': 'primary',
      'LOGOUT': 'secondary',
      'LOGIN_FAILED': 'danger',
      'PASSWORD_RESET': 'warning',
      'PASSWORD_CHANGE': 'warning',
      'ACCOUNT_LOCKED': 'danger',
      'ACCOUNT_UNLOCKED': 'success',
      'STATUS_CHANGE': 'warning',
      'ROLE_CHANGE': 'warning',
      'PERMISSION_CHANGE': 'warning',
      'BULK_UPDATE': 'warning',
      'BULK_DELETE': 'danger',
      'TRACKING_PAUSE': 'warning',
      'TRACKING_RESUME': 'success',
      'TRACKING_COMPLETE': 'success',
      'ALERT_RESOLVE': 'success',
      'MANUAL_REFRESH': 'info'
    };
    return actionMap[action] || 'secondary';
  }

  getCriticalityColor(criticality: string): 'success' | 'info' | 'warning' | 'danger' {
    const critMap: { [key: string]: 'success' | 'info' | 'warning' | 'danger' } = {
      'LOW': 'success',
      'MEDIUM': 'info',
      'HIGH': 'warning',
      'CRITICAL': 'danger'
    };
    return critMap[criticality] || 'info';
  }

  getResourceIcon(resourceType: string): string {
    const iconMap: { [key: string]: string } = {
      'USERS': 'users',
      'TRACK_CONTAINER': 'truck',
      'ORDERS': 'package',
      'CLIENTS': 'briefcase',
      'PRODUCTS': 'box',
      'BILLS': 'file-text',
      'DASHBOARD': 'home',
      'PROFILE': 'user',
      'ALERTS': 'bell',
      'SETTINGS': 'settings'
    };
    return iconMap[resourceType] || 'file';
  }

  formatDateTime(dateString: string | undefined): string {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  formatTimeAgo(dateString: string | undefined): string {
    if (!dateString) return 'Unknown';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min${diffMins === 1 ? '' : 's'} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 30) return `${diffDays} days ago`;
    
    return this.formatDateTime(dateString);
  }

  trackByLogId(index: number, log: AuditLogResponse): string {
    return log.id || index.toString();
  }

  exportAsCSV(): void {
    this.toastService.info('Exporting as CSV...', 'Export');
    const csv = this.generateCSV(this.getCurrentViewLogs());
    this.downloadFile(csv, 'audit-logs.csv', 'text/csv');
  }

  exportAsExcel(): void {
    this.toastService.info('Exporting as Excel...', 'Export');
  }

  exportAsPDF(): void {
    this.toastService.info('Exporting as PDF...', 'Export');
  }

  private getCurrentViewLogs(): AuditLogResponse[] {
    if (this.viewMode === 'table') {
      return this.tableView.paginatedLogs;
    } else {
      return this.cardsView.displayedLogs$.value;
    }
  }

  private generateCSV(logs: AuditLogResponse[]): string {
    const headers = [
      'Timestamp',
      'User',
      'Action',
      'Resource Type',
      'Criticality',
      'Message',
      'IP Address'
    ];
    
    const rows = logs.map(log => [
      this.formatDateTime(log.createdAt),
      log.userName || 'N/A',
      log.action || 'N/A',
      log.resourceType || 'N/A',
      log.criticality || 'N/A',
      log.message || 'N/A',
      log.ipAddress || 'N/A'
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

  hasChanges(log: AuditLogResponse): boolean {
    return !!(log.oldValues || log.newValues || log.changesSummary);
  }

  getChangesCount(log: AuditLogResponse): number {
    if (log.changesSummary) {
      return log.changesSummary.split(',').length;
    }
    if (log.oldValues || log.newValues) {
      const oldKeys = Object.keys(log.oldValues || {});
      const newKeys = Object.keys(log.newValues || {});
      return Math.max(oldKeys.length, newKeys.length);
    }
    return 0;
  }

  formatChanges(log: AuditLogResponse): string {
    if (log.changesSummary) {
      return log.changesSummary;
    }
    
    if (log.oldValues && log.newValues) {
      const changes: string[] = [];
      const allKeys = new Set([
        ...Object.keys(log.oldValues),
        ...Object.keys(log.newValues)
      ]);

      allKeys.forEach(key => {
        const oldVal = log.oldValues?.[key];
        const newVal = log.newValues?.[key];
        if (oldVal !== newVal) {
          changes.push(`${key}: ${oldVal} → ${newVal}`);
        }
      });

      return changes.join(', ');
    }

    return 'No changes recorded';
  }
}