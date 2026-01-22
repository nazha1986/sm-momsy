// users.component.ts - FIXED VERSION senza cache condivisa

import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild, HostListener } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { BehaviorSubject, firstValueFrom, Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';
import { BadgeComponent, DropdownComponent, ModalComponent, SkeletonComponent, StatusBadgeComponent, SpinnerComponent, AlertComponent, TagComponent } from '../../shared';
import { DrawerComponent } from '../../shared/drawer/drawer.component';
import { PaginationInfoComponent } from '../../shared/pagination/pagination-info.component';
import { FeatherModule } from 'angular-feather';
import { ModalButton, ModalService } from '../../../services/modal.service';
import { ToastService } from '../../../services/toast.service';
import { TabGroupComponent } from '../../shared/tabs/tab-group.component';
import { TabPaneComponent } from '../../shared/tabs/tab-pane.component';
import { AppliedFilter, User, UserFilters, UserStats, SYSTEM_RESOURCES, SystemResource, DEFAULT_PERMISSIONS_BY_ROLE, Location, mapLocationsToOptions } from '../../../models/user.model';
import { PasswordValidators } from '../../../utils/password-validators';
import { DropdownDividerComponent, DropdownItemComponent } from '../../shared/dropdown/dropdown-item.component';
import { TriggerDirective } from '../../shared/directives/trigger.directive';
import { LoadMoreComponent } from '../../shared/pagination/load-more.component';
import { SelectDropdownComponent, SelectOption } from '../../shared/select-dropdown/select-dropdown.component';
import { UsersService, UserQueryParams } from '../../../services/users.service';
import { EnumsService } from '../../../services/enums.service';
import { UserCreateRequest, UserUpdateRequest } from '../../../clients/sm';
import { EmailValidators } from '../../../utils/email-validator';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    BadgeComponent,
    StatusBadgeComponent,
    ModalComponent,
    DrawerComponent,
    PaginationInfoComponent,
    SkeletonComponent,
    DropdownComponent,
    DropdownItemComponent,
    DropdownDividerComponent,
    TabGroupComponent,
    TabPaneComponent,
    FeatherModule,
    SpinnerComponent,
    AlertComponent,
    TagComponent,
    TriggerDirective,
    LoadMoreComponent,
    SelectDropdownComponent
  ],
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.scss']
})
export class UsersComponent implements OnInit, OnDestroy {
  @ViewChild('userDrawer') userDrawer!: DrawerComponent;
  @ViewChild('userModal') userModal!: ModalComponent;
  @ViewChild('bulkActionModal') bulkActionModal!: ModalComponent;

  private destroy$ = new Subject<void>();

  stats$ = new BehaviorSubject<UserStats>({
    totalActive: 0,
    roleBreakdown: { admin: 0, operator: 0, viewer: 0 },
    onlineNow: 0,
    last24Hours: 0,
    inactiveOver30Days: 0,
    securityAlerts: 0,
    lastYear: 0
  });

  // ✅ TABLE VIEW - SERVER-SIDE pagination
  tableView = {
    filters: { search: '', role: 'all', status: 'all', location: 'all' } as UserFilters,
    appliedFilters: [] as AppliedFilter[],
    searchSubject: new Subject<string>(),
    sortColumn: '',
    sortDirection: 'asc' as 'asc' | 'desc',
    currentPage: 1,
    pageSize: 5,
    pageSizeOptions: [5, 10, 25, 50],
    paginatedUsers: [] as User[],
    totalUsers: 0,
    totalPages: 0,
    selectedUsers: new Set<string>()
  };

  // ✅ CARDS VIEW - SERVER-SIDE con infinite scroll
  cardsView = {
    filters: { search: '', role: 'all', status: 'all', location: 'all' } as UserFilters,
    appliedFilters: [] as AppliedFilter[],
    searchSubject: new Subject<string>(),
    displayedUsers$: new BehaviorSubject<User[]>([]),
    pageSize: 12, // Numero di cards per batch
    currentPage: 0, // 0-indexed per API
    isLoadingMore: false,
    hasMoreToLoad: false,
    totalUsers: 0,
    selectedUsers: new Set<string>()
  };

  // ✅ GROUPS VIEW - SERVER-SIDE (fetch all per location grouping)
  groupsView = {
    filters: { search: '', role: 'all', status: 'all', location: 'all' } as UserFilters,
    appliedFilters: [] as AppliedFilter[],
    searchSubject: new Subject<string>(),
    selectedUsers: new Set<string>(),
    allUsers: [] as User[], // ✅ Cache locale solo per groups view
    totalUsers: 0,
    pagination: {
      'ITALY': { currentPage: 1, pageSize: 5, sortColumn: '', sortDirection: 'asc' as 'asc' | 'desc' },
      'UAE': { currentPage: 1, pageSize: 5, sortColumn: '', sortDirection: 'asc' as 'asc' | 'desc' },
      'BELGIUM': { currentPage: 1, pageSize: 5, sortColumn: '', sortDirection: 'asc' as 'asc' | 'desc' }
    } as { [key: string]: { currentPage: number; pageSize: number; sortColumn: string; sortDirection: 'asc' | 'desc'; } }
  };

  // UI State globale
  loading = true;
  currentUser: User | null = null;
  showFilters = false;
  private _viewMode: 'table' | 'cards' | 'groups' = 'table';
  loadingFilters = false;
  loadingClearFilters = false;
  loadingRefresh = false;
  dropdownOpen: string | null = null;

  // ✅ Getter/Setter per viewMode con auto-reload
  get viewMode(): 'table' | 'cards' | 'groups' {
    return this._viewMode;
  }

  set viewMode(value: 'table' | 'cards' | 'groups') {
    if (this._viewMode !== value) {
      this._viewMode = value;
      this.loadUsers();
    }
  }

  userForm!: FormGroup;
  bulkActionForm!: FormGroup;
  userFormMode: 'create' | 'edit' = 'create';
  currentFormStep: number = 1;
  showPassword = false;
  showConfirmPassword = false;
  passwordStrength = 0;
  passwordStrengthLabel = '';
  passwordStrengthColor = '';
  emailCheckLoading = false;
  emailAvailable = true;

  systemResources = SYSTEM_RESOURCES;
  locationOptions: SelectOption[] = [];
  roleOptions: SelectOption[] = [];
  statusOptions: SelectOption[] = [];
  languageOptions: SelectOption[] = [];

  creationStatus: 'idle' | 'creating' | 'completed' = 'idle';
  creationStatusMessage = '';
  creationProgress = 0;

  constructor(
    private fb: FormBuilder,
    private modalService: ModalService,
    private toastService: ToastService,
    private usersService: UsersService,
    private enumsService: EnumsService,
    private cdr: ChangeDetectorRef
  ) {
    this.initializeForms();
    this.setupSearchSubscriptions();
  }

  ngOnInit() {
    this.loadEnums();
    this.loadUsers();
    this.loadStats();
    this.setupPasswordStrengthWatcher();
    this.setupEmailValidation();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ============================================
  // INFINITE SCROLL - Solo per CARDS VIEW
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

  private loadEnums() {
    this.enumsService.locations$
      .pipe(takeUntil(this.destroy$))
      .subscribe(locations => {
        this.locationOptions = mapLocationsToOptions(locations);
      });

    this.enumsService.roles$
      .pipe(takeUntil(this.destroy$))
      .subscribe(roles => {
        this.roleOptions = roles.map(role => ({
          label: role.label || role.value || '',
          value: role.value || ''
        }));
      });

    this.enumsService.statuses$
      .pipe(takeUntil(this.destroy$))
      .subscribe(statuses => {
        this.statusOptions = statuses.map(status => ({
          label: status.label || status.value || '',
          value: status.value || ''
        }));
      });

    this.enumsService.languages$
      .pipe(takeUntil(this.destroy$))
      .subscribe(languages => {
        this.languageOptions = languages.map(lang => ({
          label: lang.label || lang.value || '',
          value: lang.value || ''
        }));
      });
  }

  // ============================================
  // SETUP SEARCH per ogni view
  // ============================================
  private setupSearchSubscriptions() {
    // TABLE VIEW Search - SERVER-SIDE
    this.tableView.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntil(this.destroy$)
    ).subscribe(searchTerm => {
      this.tableView.filters.search = searchTerm;
      this.tableView.currentPage = 1;
      this.loadTableUsers();
    });

    // CARDS VIEW Search - SERVER-SIDE
    this.cardsView.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntil(this.destroy$)
    ).subscribe(searchTerm => {
      this.cardsView.filters.search = searchTerm;
      this.resetCardsView();
      this.loadCardsUsers();
    });

    // GROUPS VIEW Search - SERVER-SIDE
    this.groupsView.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntil(this.destroy$)
    ).subscribe(searchTerm => {
      this.groupsView.filters.search = searchTerm;
      this.resetGroupsPagination();
      this.loadGroupsUsers();
    });
  }

  // ============================================
  // DATA LOADING
  // ============================================
  loadUsers() {
    this.loading = true;
    this.loadingRefresh = true;

    if (this.viewMode === 'table') {
      this.loadTableUsers();
    } else if (this.viewMode === 'cards') {
      this.cardsView.currentPage = 0,
      this.loadCardsUsers();
    } else {
      this.loadGroupsUsers();
    }
  }

  // ============================================
  // ✅ TABLE VIEW - SERVER-SIDE
  // ============================================
  private loadTableUsers() {
    const params = this.buildTableApiParams();

    this.usersService.getAllUsers(params)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.tableView.paginatedUsers = response.users;
          this.tableView.totalUsers = response.totalElements;
          this.tableView.totalPages = response.totalPages;
          this.updateTableAppliedFilters();
          this.loading = false;
          this.loadingRefresh = false;
        },
        error: (error) => {
          console.error('Failed to load table users:', error);
          this.loading = false;
          this.loadingRefresh = false;
        }
      });
  }

  private buildTableApiParams(): UserQueryParams {
    const filters = this.tableView.filters;
    let locationIds: string[] | undefined;

    if (filters.location !== 'all') {
      const locationId = this.getLocationId(filters.location);
      locationIds = locationId ? [locationId] : undefined;
    }

    return {
      search: filters.search || undefined,
      role: filters.role !== 'all' ? (filters.role as any) : undefined,
      status: filters.status !== 'all' ? (filters.status as any) : undefined,
      locationIds,
      page: this.tableView.currentPage - 1, // API usa 0-indexed
      size: this.tableView.pageSize,
      sortBy: this.tableView.sortColumn || undefined,
      sortDirection: this.tableView.sortDirection?.toUpperCase() as ('ASC' | 'DESC') || undefined
    };
  }

  private updateTableAppliedFilters() {
    this.tableView.appliedFilters = [];

    if (this.tableView.filters.role !== 'all') {
      const roleLabel = this.roleOptions.find(r => r.value === this.tableView.filters.role)?.label || this.tableView.filters.role;
      this.tableView.appliedFilters.push({
        key: 'role',
        label: `Role: ${roleLabel}`,
        value: this.tableView.filters.role
      });
    }

    if (this.tableView.filters.status !== 'all') {
      const statusLabel = this.statusOptions.find(s => s.value === this.tableView.filters.status)?.label || this.tableView.filters.status;
      this.tableView.appliedFilters.push({
        key: 'status',
        label: `Status: ${statusLabel}`,
        value: this.tableView.filters.status
      });
    }

    if (this.tableView.filters.location !== 'all') {
      const locationLabel = this.locationOptions.find(l => l.value === this.tableView.filters.location)?.label || this.tableView.filters.location;
      this.tableView.appliedFilters.push({
        key: 'location',
        label: `Location: ${locationLabel}`,
        value: this.tableView.filters.location
      });
    }
  }

  onTableSearchChange(searchTerm: string) {
    this.tableView.searchSubject.next(searchTerm);
  }

  onTablePageChange(page: number) {
    this.tableView.currentPage = page;
    this.loadTableUsers();
  }

  onTablePageSizeChange(size: number) {
    this.tableView.pageSize = size;
    this.tableView.currentPage = 1;
    this.loadTableUsers();
  }

  sortTable(column: string) {
    if (this.tableView.sortColumn === column) {
      this.tableView.sortDirection = this.tableView.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.tableView.sortColumn = column;
      this.tableView.sortDirection = 'asc';
    }
    this.tableView.currentPage = 1;
    this.loadTableUsers();
  }

  getTableSortClass(column: string): string {
    if (this.tableView.sortColumn !== column) return 'sortable';
    return this.tableView.sortDirection === 'asc' ? 'sortable sorted-asc' : 'sortable sorted-desc';
  }

  applyTableFiltersClick() {
    this.loadingFilters = true;
    this.tableView.currentPage = 1;
    this.loadTableUsers();
    setTimeout(() => {
      this.loadingFilters = false;
    }, 300);
  }

  resetTableFilters() {
    this.loadingClearFilters = true;
    this.tableView.filters = { search: '', role: 'all', status: 'all', location: 'all' };
    this.tableView.appliedFilters = [];
    this.tableView.currentPage = 1;
    this.loadTableUsers();
    setTimeout(() => {
      this.loadingClearFilters = false;
    }, 300);
  }

  removeTableFilter(filterKey: string) {
    if (filterKey === 'role') this.tableView.filters.role = 'all';
    else if (filterKey === 'status') this.tableView.filters.status = 'all';
    else if (filterKey === 'location') this.tableView.filters.location = 'all';
    this.applyTableFiltersClick();
  }

  toggleAllTableUsers() {
    const currentPageUserIds = this.tableView.paginatedUsers.map(u => u.id);
    const allCurrentPageSelected = currentPageUserIds.every(id =>
      this.tableView.selectedUsers.has(id)
    );

    if (allCurrentPageSelected) {
      currentPageUserIds.forEach(id => this.tableView.selectedUsers.delete(id));
    } else {
      currentPageUserIds.forEach(id => this.tableView.selectedUsers.add(id));
    }

    this.cdr.detectChanges();
  }

  toggleTableUserSelection(userId: string) {
    if (this.tableView.selectedUsers.has(userId)) {
      this.tableView.selectedUsers.delete(userId);
    } else {
      this.tableView.selectedUsers.add(userId);
    }
  }

  // ============================================
  // ✅ CARDS VIEW - SERVER-SIDE con Infinite Scroll
  // ============================================
  private loadCardsUsers() {
    const params = this.buildCardsApiParams();

    this.usersService.getAllUsers(params)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          const newUsers = response.users;
          
          // ✅ Append o replace in base alla pagina
          if (this.cardsView.currentPage === 0) {
            // Prima pagina: replace
            this.cardsView.displayedUsers$.next(newUsers);
          } else {
            // Pagine successive: append
            const current = this.cardsView.displayedUsers$.value;
            this.cardsView.displayedUsers$.next([...current, ...newUsers]);
          }

          this.cardsView.totalUsers = response.totalElements;
          
          // ✅ Calcola hasMoreToLoad
          const loadedCount = this.cardsView.displayedUsers$.value.length;
          this.cardsView.hasMoreToLoad = loadedCount < response.totalElements;

          this.updateCardsAppliedFilters();
          this.loading = false;
          this.loadingRefresh = false;
        },
        error: (error) => {
          console.error('Failed to load cards users:', error);
          this.loading = false;
          this.loadingRefresh = false;
          this.cardsView.isLoadingMore = false;
        }
      });
  }

  private buildCardsApiParams(): UserQueryParams {
    const filters = this.cardsView.filters;
    let locationIds: string[] | undefined;

    if (filters.location !== 'all') {
      const locationId = this.getLocationId(filters.location);
      locationIds = locationId ? [locationId] : undefined;
    }

    return {
      search: filters.search || undefined,
      role: filters.role !== 'all' ? (filters.role as any) : undefined,
      status: filters.status !== 'all' ? (filters.status as any) : undefined,
      locationIds,
      page: this.cardsView.currentPage, // 0-indexed
      size: this.cardsView.pageSize,
      sortBy: undefined,
      sortDirection: undefined
    };
  }

  private updateCardsAppliedFilters() {
    this.cardsView.appliedFilters = [];

    if (this.cardsView.filters.role !== 'all') {
      const roleLabel = this.roleOptions.find(r => r.value === this.cardsView.filters.role)?.label || this.cardsView.filters.role;
      this.cardsView.appliedFilters.push({
        key: 'role',
        label: `Role: ${roleLabel}`,
        value: this.cardsView.filters.role
      });
    }

    if (this.cardsView.filters.status !== 'all') {
      const statusLabel = this.statusOptions.find(s => s.value === this.cardsView.filters.status)?.label || this.cardsView.filters.status;
      this.cardsView.appliedFilters.push({
        key: 'status',
        label: `Status: ${statusLabel}`,
        value: this.cardsView.filters.status
      });
    }

    if (this.cardsView.filters.location !== 'all') {
      const locationLabel = this.locationOptions.find(l => l.value === this.cardsView.filters.location)?.label || this.cardsView.filters.location;
      this.cardsView.appliedFilters.push({
        key: 'location',
        label: `Location: ${locationLabel}`,
        value: this.cardsView.filters.location
      });
    }
  }

  private resetCardsView() {
    this.cardsView.currentPage = 0;
    this.cardsView.hasMoreToLoad = false;
    this.cardsView.displayedUsers$.next([]);
    this.cardsView.totalUsers = 0;
  }

  onCardsSearchChange(searchTerm: string) {
    this.cardsView.searchSubject.next(searchTerm);
  }

  loadMoreCards() {
    if (!this.cardsView.hasMoreToLoad || this.cardsView.isLoadingMore) return;

    this.cardsView.isLoadingMore = true;
    this.cardsView.currentPage++; // Incrementa pagina

    this.loadCardsUsers();

    // ✅ Reset loading state dopo risposta
    setTimeout(() => {
      this.cardsView.isLoadingMore = false;
    }, 500);
  }

  applyCardsFiltersClick() {
    this.loadingFilters = true;
    this.resetCardsView();
    this.loadCardsUsers();
    setTimeout(() => {
      this.loadingFilters = false;
    }, 300);
  }

  resetCardsFilters() {
    this.loadingClearFilters = true;
    this.cardsView.filters = { search: '', role: 'all', status: 'all', location: 'all' };
    this.cardsView.appliedFilters = [];
    this.resetCardsView();
    this.loadCardsUsers();
    setTimeout(() => {
      this.loadingClearFilters = false;
    }, 300);
  }

  removeCardsFilter(filterKey: string) {
    if (filterKey === 'role') this.cardsView.filters.role = 'all';
    else if (filterKey === 'status') this.cardsView.filters.status = 'all';
    else if (filterKey === 'location') this.cardsView.filters.location = 'all';
    this.applyCardsFiltersClick();
  }

  toggleCardsUserSelection(userId: string) {
    if (this.cardsView.selectedUsers.has(userId)) {
      this.cardsView.selectedUsers.delete(userId);
    } else {
      this.cardsView.selectedUsers.add(userId);
    }
  }

  // ============================================
  // ✅ GROUPS VIEW - SERVER-SIDE (fetch all per grouping)
  // ============================================
  private loadGroupsUsers() {
    const params = this.buildGroupsApiParams();

    this.usersService.getAllUsers(params)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.groupsView.allUsers = response.users;
          this.groupsView.totalUsers = response.totalElements;
          this.updateGroupsAppliedFilters();
          this.loading = false;
          this.loadingRefresh = false;
        },
        error: (error) => {
          console.error('Failed to load groups users:', error);
          this.loading = false;
          this.loadingRefresh = false;
        }
      });
  }

  private buildGroupsApiParams(): UserQueryParams {
    const filters = this.groupsView.filters;

    return {
      search: filters.search || undefined,
      role: filters.role !== 'all' ? (filters.role as any) : undefined,
      status: filters.status !== 'all' ? (filters.status as any) : undefined,
      locationIds: undefined, // ✅ No location filter, serve tutto per grouping
      page: 0,
      size: 1000, // ✅ Fetch all per client-side grouping
      sortBy: undefined,
      sortDirection: undefined
    };
  }

  private updateGroupsAppliedFilters() {
    this.groupsView.appliedFilters = [];

    if (this.groupsView.filters.role !== 'all') {
      const roleLabel = this.roleOptions.find(r => r.value === this.groupsView.filters.role)?.label || this.groupsView.filters.role;
      this.groupsView.appliedFilters.push({
        key: 'role',
        label: `Role: ${roleLabel}`,
        value: this.groupsView.filters.role
      });
    }

    if (this.groupsView.filters.status !== 'all') {
      const statusLabel = this.statusOptions.find(s => s.value === this.groupsView.filters.status)?.label || this.groupsView.filters.status;
      this.groupsView.appliedFilters.push({
        key: 'status',
        label: `Status: ${statusLabel}`,
        value: this.groupsView.filters.status
      });
    }
  }

  private resetGroupsPagination() {
    Object.keys(this.groupsView.pagination).forEach(location => {
      this.groupsView.pagination[location].currentPage = 1;
    });
  }

  onGroupsSearchChange(searchTerm: string) {
    this.groupsView.searchSubject.next(searchTerm);
  }

  getUsersByLocation(location: string): User[] {
    let users = this.getFilteredAndSortedUsers(
      this.groupsView.allUsers,
      this.groupsView.filters,
      this.groupsView.pagination[location].sortColumn,
      this.groupsView.pagination[location].sortDirection
    ).filter((u: User) => u.locations.includes(location as Location));

    const pagination = this.groupsView.pagination[location];
    const startIndex = (pagination.currentPage - 1) * pagination.pageSize;
    const endIndex = startIndex + pagination.pageSize;

    return users.slice(startIndex, endIndex);
  }

  getTotalUsersByLocation(location: string): number {
    return this.getFilteredAndSortedUsers(
      this.groupsView.allUsers,
      this.groupsView.filters,
      this.groupsView.pagination[location].sortColumn,
      this.groupsView.pagination[location].sortDirection
    ).filter((u: User) => u.locations.includes(location as Location)).length;
  }

  onGroupPageChange(location: string, page: number) {
    this.groupsView.pagination[location].currentPage = page;
  }

  onGroupPageSizeChange(location: string, size: number) {
    this.groupsView.pagination[location].pageSize = size;
    this.groupsView.pagination[location].currentPage = 1;
  }

  sortGroupTable(location: string, column: string) {
    const pagination = this.groupsView.pagination[location];
    if (pagination.sortColumn === column) {
      pagination.sortDirection = pagination.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      pagination.sortColumn = column;
      pagination.sortDirection = 'asc';
    }
  }

  getGroupSortClass(location: string, column: string): string {
    const pagination = this.groupsView.pagination[location];
    if (pagination.sortColumn !== column) return 'sortable';
    return pagination.sortDirection === 'asc' ? 'sortable sorted-asc' : 'sortable sorted-desc';
  }

  applyGroupsFiltersClick() {
    this.loadingFilters = true;
    this.resetGroupsPagination();
    this.loadGroupsUsers();
    setTimeout(() => {
      this.loadingFilters = false;
    }, 300);
  }

  resetGroupsFilters() {
    this.loadingClearFilters = true;
    this.groupsView.filters = { search: '', role: 'all', status: 'all', location: 'all' };
    this.groupsView.appliedFilters = [];
    this.resetGroupsPagination();
    this.loadGroupsUsers();
    setTimeout(() => {
      this.loadingClearFilters = false;
    }, 300);
  }

  removeGroupsFilter(filterKey: string) {
    if (filterKey === 'role') this.groupsView.filters.role = 'all';
    else if (filterKey === 'status') this.groupsView.filters.status = 'all';
    else if (filterKey === 'location') this.groupsView.filters.location = 'all';this.applyGroupsFiltersClick();
  }

  toggleAllGroupUsers(location: string, event: any) {
    const users = this.getUsersByLocation(location);
    const isChecked = event.target.checked;

    if (isChecked) {
      users.forEach((u: User) => this.groupsView.selectedUsers.add(u.id));
    } else {
      users.forEach((u: User) => this.groupsView.selectedUsers.delete(u.id));
    }

    this.cdr.detectChanges();
  }

  toggleGroupUserSelection(userId: string) {
    if (this.groupsView.selectedUsers.has(userId)) {
      this.groupsView.selectedUsers.delete(userId);
    } else {
      this.groupsView.selectedUsers.add(userId);
    }
  }

  // ============================================
  // ✅ COMMON FILTERING & SORTING LOGIC (CLIENT-SIDE per Groups)
  // ============================================
  private getFilteredAndSortedUsers(
    users: User[],
    filters: UserFilters,
    sortColumn: string,
    sortDirection: 'asc' | 'desc'
  ): User[] {
    let filtered = [...users];

    // Search
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(u =>
        u.firstName.toLowerCase().includes(searchLower) ||
        u.lastName.toLowerCase().includes(searchLower) ||
        u.email.toLowerCase().includes(searchLower)
      );
    }

    // Filters
    if (filters.role !== 'all') filtered = filtered.filter(u => u.role === filters.role);
    if (filters.status !== 'all') filtered = filtered.filter(u => u.status === filters.status);
    if (filters.location !== 'all') {
      filtered = filtered.filter(u => u.locations.includes(filters.location as Location));
    }

    // Sorting
    if (sortColumn) {
      filtered.sort((a, b) => {
        let aValue: any, bValue: any;

        switch (sortColumn) {
          case 'name':
            aValue = `${a.firstName} ${a.lastName}`.toLowerCase();
            bValue = `${b.firstName} ${b.lastName}`.toLowerCase();
            break;
          case 'role':
            aValue = a.role;
            bValue = b.role;
            break;
          case 'location':
            aValue = a.locations[0] || '';
            bValue = b.locations[0] || '';
            break;
          case 'status':
            aValue = a.status;
            bValue = b.status;
            break;
          case 'lastLogin':
            aValue = a.lastLogin ? a.lastLogin.getTime() : 0;
            bValue = b.lastLogin ? b.lastLogin.getTime() : 0;
            break;
          default:
            return 0;
        }

        if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return filtered;
  }

  // ============================================
  // STATS
  // ============================================
  private loadStats() {
    this.usersService.getUserStats()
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

  // ============================================
  // VIEW SWITCHING
  // ============================================
  toggleFilters() {
    this.showFilters = !this.showFilters;
  }

  get currentFilters(): UserFilters {
    if (this.viewMode === 'table') return this.tableView.filters;
    if (this.viewMode === 'cards') return this.cardsView.filters;
    return this.groupsView.filters;
  }

  get currentAppliedFilters(): AppliedFilter[] {
    if (this.viewMode === 'table') return this.tableView.appliedFilters;
    if (this.viewMode === 'cards') return this.cardsView.appliedFilters;
    return this.groupsView.appliedFilters;
  }

  get currentSelectedUsers(): Set<string> {
    if (this.viewMode === 'table') return this.tableView.selectedUsers;
    if (this.viewMode === 'cards') return this.cardsView.selectedUsers;
    return this.groupsView.selectedUsers;
  }

  // ============================================
  // FORMS & MODALS
  // ============================================
  private initializeForms() {
    this.userForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email, EmailValidators.emailDomainValidator]],
      phone: [''],
      whatsappPhone: [''],
      role: ['OPERATOR', Validators.required],
      status: ['ACTIVE'],
      locations: [['ITALY'], Validators.required],
      secondaryLocations: [[]],
      language: ['EN'],
      emailNotifications: [true],
      whatsappNotifications: [false],
      inAppNotifications: [true],
      notificationStartTime: ['08:00'],
      notificationEndTime: ['20:00'],
      password: [''],
      confirmPassword: [''],
      permissions: this.fb.group({
        users: this.fb.group({
          view: [false],
          create: [false],
          edit: [false],
          delete: [false]
        }),
        orders: this.fb.group({
          view: [false],
          create: [false],
          edit: [false],
          delete: [false]
        }),
        track_container: this.fb.group({
          view: [false],
          create: [false],
          edit: [false],
          delete: [false]
        }),
        dashboard: this.fb.group({
          view: [false],
          create: [false],
          edit: [false],
          delete: [false]
        }),
        clients: this.fb.group({
          view: [false],
          create: [false],
          edit: [false],
          delete: [false]
        }),
        products: this.fb.group({
          view: [false],
          create: [false],
          edit: [false],
          delete: [false]
        }),
        profile: this.fb.group({
          view: [false],
          create: [false],
          edit: [false],
          delete: [false]
        }),
        bills: this.fb.group({
          view: [false],
          create: [false],
          edit: [false],
          delete: [false]
        }),
        audit: this.fb.group({
          view: [false],
          create: [false],
          edit: [false],
          delete: [false]
        })
      })
    }, { validators: PasswordValidators.matchPassword('password', 'confirmPassword') });

    this.bulkActionForm = this.fb.group({
      action: [''],
      role: [''],
      status: ['']
    });

    this.userForm.get('role')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(role => {
        if (role) this.updatePermissionsForRole(role);
      });
  }

  formatLocations(locations: Location[]): string {
    if (!locations || locations.length === 0) return '';
    return locations.map(loc => {
      const option = this.locationOptions.find(o => o.value === loc);
      return option ? `${option.value}` : loc;
    }).join(', ');
  }

  formatLocation(location: Location): string {
    const option = this.locationOptions.find(o => o.value === location);
    return option ? `${option.value}` : location;
  }

  private setupPasswordStrengthWatcher() {
    this.userForm.get('password')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(password => {
        if (password) {
          this.passwordStrength = PasswordValidators.calculateStrength(password);
          this.passwordStrengthLabel = PasswordValidators.getStrengthLabel(this.passwordStrength);
          this.passwordStrengthColor = PasswordValidators.getStrengthColor(this.passwordStrength);
        } else {
          this.passwordStrength = 0;
          this.passwordStrengthLabel = '';
          this.passwordStrengthColor = '';
        }
      });
  }

  private setupEmailValidation() {
    this.userForm.get('email')?.valueChanges
      .pipe(
        debounceTime(500),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(email => {
        if (email && this.userForm.get('email')?.valid) {
          this.checkEmailAvailability(email);
        }
      });
  }

  private checkEmailAvailability(email: string) {
    this.emailCheckLoading = true;
    const excludeUserId = this.userFormMode === 'edit' ? this.currentUser?.id : undefined;

    this.usersService.checkEmailAvailability(email, excludeUserId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (available) => {
          this.emailAvailable = available;
          this.emailCheckLoading = false;
          if (!available) {
            this.userForm.get('email')?.setErrors({ emailTaken: true });
          }
        },
        error: () => {
          this.emailCheckLoading = false;
        }
      });
  }

  private updatePermissionsForRole(role: string) {
    const defaultPermissions = DEFAULT_PERMISSIONS_BY_ROLE[role as keyof typeof DEFAULT_PERMISSIONS_BY_ROLE];
    if (defaultPermissions) {
      this.userForm.patchValue({
        permissions: defaultPermissions
      }, { emitEvent: false });
    }
  }

  openUserModal(user?: User) {
    if (user) {
      this.userFormMode = 'edit';
      this.currentUser = user;
      const userPermissions = this.buildPermissionsFormValue(user.permissions);

      this.userForm.patchValue({
        ...user,
        permissions: userPermissions
      });

      this.userForm.get('password')?.clearValidators();
      this.userForm.get('confirmPassword')?.clearValidators();
      this.userForm.get('password')?.updateValueAndValidity();
      this.userForm.get('confirmPassword')?.updateValueAndValidity();
    } else {
      this.userFormMode = 'create';
      this.currentUser = null;
      this.resetUserForm();

      this.userForm.get('password')?.setValidators([
        Validators.required,
        Validators.minLength(8),
        PasswordValidators.strong
      ]);
      this.userForm.get('confirmPassword')?.setValidators([Validators.required]);
      this.userForm.get('password')?.updateValueAndValidity();
      this.userForm.get('confirmPassword')?.updateValueAndValidity();
    }

    this.currentFormStep = 1;
    this.creationStatus = 'idle';
    this.creationProgress = 0;
    this.showPassword = false;
    this.showConfirmPassword = false;
    this.passwordStrength = 0;
    this.userModal.open();
  }

  private buildPermissionsFormValue(userPermissions: any): any {
    const formValue: any = {};
    SYSTEM_RESOURCES.forEach(resource => {
      formValue[resource.key] = {
        view: userPermissions?.[resource.key]?.view ?? false,
        create: userPermissions?.[resource.key]?.create ?? false,
        edit: userPermissions?.[resource.key]?.edit ?? false,
        delete: userPermissions?.[resource.key]?.delete ?? false
      };
    });
    return formValue;
  }

  private resetUserForm() {
    this.userForm.reset({
      status: 'ACTIVE',
      role: 'OPERATOR',
      location: 'ITALY',
      language: 'EN',
      emailNotifications: true,
      whatsappNotifications: false,
      inAppNotifications: true,
      notificationStartTime: '08:00',
      notificationEndTime: '20:00',
      permissions: DEFAULT_PERMISSIONS_BY_ROLE.OPERATOR
    });
  }

  nextFormStep() {
    if (this.currentFormStep < 4) {
      if (!this.validateCurrentStep()) return;
      this.currentFormStep++;
      this.cdr.detectChanges();
    }
  }

  previousFormStep() {
    if (this.currentFormStep > 1) {
      this.currentFormStep--;
      this.cdr.detectChanges();
    }
  }

  private validateCurrentStep(): boolean {
    switch (this.currentFormStep) {
      case 1:
        const basicControls = ['firstName', 'lastName', 'email', 'locations'];
        if (this.userFormMode === 'create') {
          basicControls.push('password', 'confirmPassword');
        }

        const allValid = basicControls.every(control => {
          const field = this.userForm.get(control);
          return field?.valid ?? false;
        });

        if (!allValid) {
          basicControls.forEach(control => {
            this.userForm.get(control)?.markAsTouched();
          });
          return false;
        }

        if (!this.emailAvailable) return false;
        return true;

      case 2:
        return (this.userForm.get('role')?.valid ?? false);

      case 3:
      case 4:
        return true;

      default:
        return true;
    }
  }

  async saveUser() {
    if (!this.userForm.valid) {
      Object.keys(this.userForm.controls).forEach(key => {
        this.userForm.get(key)?.markAsTouched();
      });
      return;
    }

    const formData = this.userForm.value;
    const payload = this.buildUserPayload(formData);

    if (this.userFormMode === 'create') {
      this.creationStatus = 'creating';
      this.creationProgress = 0;
      this.creationStatusMessage = 'Creating user...';

      try {
        const newUser = await firstValueFrom(
          this.usersService.createUser(payload as UserCreateRequest)
        );

        this.simulateCreationProgress(() => {
          this.creationStatus = 'completed';
          this.toastService.success('User created successfully!', 'Success');
          this.loadUsers();
          this.loadStats();
        });
      } catch (error: any) {
        this.creationStatus = 'idle';
        console.error('Create user failed:', error);
      }
    } else {
      try {
        await firstValueFrom(
          this.usersService.updateUser(
            this.currentUser!.id,
            payload as UserUpdateRequest
          )
        );

        this.toastService.success('User updated successfully!', 'Success');
        this.userModal.close();
        this.loadUsers();
        this.loadStats();
      } catch (error) {
        console.error('Update user failed:', error);
      }
    }
  }

  private getLocationId(locationLabel: string): string | undefined {
    const option = this.locationOptions.find(opt => opt.value === locationLabel);
    return option?.id;
  }

  private buildUserPayload(formData: any): UserCreateRequest | UserUpdateRequest {
    const locationLabels: string[] = Array.isArray(formData.locations)
      ? formData.locations
      : (formData.locations ? [formData.locations] : []);

    const locationIds: string[] = locationLabels
      .map(label => this.getLocationId(label))
      .filter((id): id is string => id !== undefined);

    const base: any = {
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      phone: formData.phone || undefined,
      whatsappPhone: formData.whatsappPhone || undefined,
      role: formData.role,
      status: formData.status,
      primaryLocationId: locationIds.length > 0 ? locationIds[0] : undefined,
      locationIds: locationIds,
      language: formData.language,
      permissions: formData.permissions,
      emailNotifications: formData.emailNotifications,
      whatsappNotifications: formData.whatsappNotifications,
      inAppNotifications: formData.inAppNotifications,
      notificationStartTime: formData.notificationStartTime,
      notificationEndTime: formData.notificationEndTime,
      avatar: formData.avatar || undefined
    };

    if (this.userFormMode === 'create') {
      (base as UserCreateRequest).password = formData.password;
    }

    return base;
  }

  private simulateCreationProgress(onComplete: () => void) {
    const steps = [
      { progress: 25, message: 'Creating user account...', delay: 800 },
      { progress: 50, message: 'Setting up permissions...', delay: 800 },
      { progress: 75, message: 'Configuring notifications...', delay: 800 },
      { progress: 95, message: 'Finalizing setup...', delay: 500 },
      { progress: 100, message: 'User Created Successfully', delay: 300 }
    ];

    let currentStep = 0;

    const processStep = () => {
      if (currentStep < steps.length) {
        const step = steps[currentStep];
        setTimeout(() => {
          this.creationProgress = step.progress;
          this.creationStatusMessage = step.message;

          if (step.progress === 100) {
            onComplete();
          } else {
            currentStep++;
            processStep();
          }
        }, step.delay);
      }
    };

    processStep();
  }

  openUserDrawer(user: User) {
    this.currentUser = user;
    this.userDrawer.open();
  }

  toggleUserStatus(user: User) {
    const action = user.status === 'ACTIVE' ? 'Disable' : 'Enable';

    this.modalService.confirmNoHeaderWithIcon({
      title: `${action} User`,
      message: `Are you sure you want to ${action.toLowerCase()} <strong>${user.firstName} ${user.lastName}</strong>?`,
      icon: 'alert-circle',
      iconColor: 'warning',
      confirmText: action,
      cancelText: 'Cancel',
      confirmType: 'warning',
      onConfirm: async () => {
        try {
          this.toastService.clearByType('danger');
          await firstValueFrom(this.usersService.toggleUserStatus(user.id));
          this.toastService.success(`User ${action.toLowerCase()}d successfully`, 'Success');
          this.loadUsers();
          this.loadStats();
        } catch (error) {
          console.error('Toggle status failed:', error);
        }
      }
    });
  }

  resetPassword(user: User) {
    this.currentUser = user;

    this.modalService.confirmNoHeaderWithIcon({
      title: 'Reset Password',
      message: `Send password reset email to <strong>${user.firstName} ${user.lastName}</strong>?`,
      icon: 'repeat',
      iconColor: 'warning',
      confirmText: 'Send',
      cancelText: 'Cancel',
      confirmType: 'warning',
      onConfirm: async () => {
        try {
          this.toastService.clearByType('danger');
          const result = await firstValueFrom(
            this.usersService.resetUserPassword(user.id)
          );
          this.toastService.success(result.message, 'Success');
        } catch (error) {
          console.error('Reset password failed:', error);
        }
      }
    });
  }

  deleteUser(user: User) {
    this.currentUser = user;

    this.modalService.confirmNoHeaderWithIcon({
      title: 'Delete User',
      message: `Are you sure you want to delete <strong>${user.firstName} ${user.lastName}</strong>?`,
      icon: 'alert-triangle',
      iconColor: 'danger',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      confirmType: 'danger',
      onConfirm: async () => {
        try {
          this.toastService.clearByType('danger');
          await firstValueFrom(this.usersService.deleteUser(user.id));
          this.toastService.success(
            `User ${user.firstName} ${user.lastName} deleted successfully`,
            'Success'
          );
          this.loadUsers();
          this.loadStats();
        } catch (error) {
          console.error('Delete user failed:', error);
        }
      }
    });
  }

  openBulkAction(action: string) {
    this.bulkActionForm.patchValue({ action });
    this.bulkActionModal.open();
  }

  async executeBulkAction() {
    const action = this.bulkActionForm.value.action;
    const selectedUserIds = Array.from(this.currentSelectedUsers);

    if (action === 'changeRole' && !this.bulkActionForm.value.role) {
      this.toastService.warning('Please select a role', 'Validation Error');
      return;
    }

    if (action === 'changeStatus' && !this.bulkActionForm.value.status) {
      this.toastService.warning('Please select a status', 'Validation Error');
      return;
    }

    try {
      switch (action) {
        case 'changeRole':
          const newRole = this.bulkActionForm.value.role;
          const roleResult = await firstValueFrom(
            this.usersService.bulkUpdateUsers(selectedUserIds, { role: newRole })
          );
          this.toastService.success(
            `Role updated for ${roleResult.success} user(s)`,
            'Success'
          );
          break;

        case 'changeStatus':
          const newStatus = this.bulkActionForm.value.status;
          const statusResult = await firstValueFrom(
            this.usersService.bulkUpdateUsers(selectedUserIds, { status: newStatus })
          );
          this.toastService.success(
            `Status updated for ${statusResult.success} user(s)`,
            'Success'
          );
          break;

        case 'delete':
          const deleteResult = await firstValueFrom(
            this.usersService.bulkDeleteUsers(selectedUserIds)
          );
          this.toastService.success(
            `${deleteResult.success} user(s) deleted successfully`,
            'Success'
          );
          break;
      }

      this.bulkActionModal.close();
      this.currentSelectedUsers.clear();
      this.bulkActionForm.reset();
      this.loadUsers();
      this.loadStats();
    } catch (error) {
      console.error('Bulk action failed:', error);
    }
  }

  // ============================================
  // UTILITY METHODS
  // ============================================
  getUserInitials(user: User): string {
    return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
  }

  getRoleColor(role: string): 'success' | 'primary' | 'secondary' {
    const roleMap: { [key: string]: 'success' | 'primary' | 'secondary' } = {
      'ADMIN': 'success',
      'OPERATOR': 'primary',
      'VIEWER': 'secondary'
    };
    return roleMap[role] || 'secondary';
  }

  formatLastLogin(date: Date | undefined): string {
    if (!date) return 'Never';

    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins === 1 ? '' : 's'} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 30) return `${diffDays} days ago`;

    return date.toLocaleDateString('en-US');
  }

  isOnline(user: User): boolean {
    if (!user.lastLogin) return false;
    const now = new Date();
    const diffMs = now.getTime() - user.lastLogin.getTime();
    return diffMs < 15 * 60 * 1000; // 15 minutes
  }

  trackByUserId(index: number, user: User): string {
    return user.id;
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPasswordVisibility() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  getPermissionValue(resource: SystemResource, action: any): boolean {
    const permissionsGroup = this.userForm.get('permissions') as any;
    return permissionsGroup?.get(resource)?.get(action)?.value ?? false;
  }

  togglePermission(resource: SystemResource, action: any) {
    const permissionsGroup = this.userForm.get('permissions') as any;
    const currentValue = permissionsGroup?.get(resource)?.get(action)?.value;
    permissionsGroup?.get(resource)?.get(action)?.setValue(!currentValue);
  }

  hasPermission(user: User, resource: SystemResource, action: string): boolean {
    return user.permissions?.[resource]?.[action as keyof typeof user.permissions.users] ?? false;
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
      },
      {
        text: 'Delete',
        type: 'danger',
        size: 'sm',
        class: 'btn--outline',
        icon: 'trash-2',
        isVisible: true,
        onClick: () => {
          this.deleteUser(this.currentUser!);
        }
      },
      {
        text: 'Edit User',
        type: 'primary',
        size: 'sm',
        class: 'btn--outline',
        icon: 'edit',
        isVisible: true,
        onClick: () => {
          this.openUserModal(this.currentUser!);
        }
      }
    ];
  }

  getModalCreateEditUserButtons(): ModalButton[] {
    return [
      {
        text: 'Previous',
        type: 'primary',
        size: 'sm',
        class: 'btn--outline',
        icon: 'chevron-left',
        closeOnClick: false,
        isVisible: this.currentFormStep > 1 && this.creationStatus === 'idle',
        onClick: () => {
          this.previousFormStep();
        }
      },
      {
        text: 'Close',
        type: 'secondary',
        size: 'sm',
        class: 'btn--outline ml-auto',
        icon: 'x',
        isVisible: this.creationStatus !== 'creating',
        closeOnClick: true
      },
      {
        text: 'Next',
        type: 'primary',
        size: 'sm',
        class: 'btn--outline',
        icon: 'chevron-right',
        isVisible: this.currentFormStep < 4 && this.creationStatus === 'idle',
        disabled: this.userForm.invalid,
        iconPosition: 'right',
        closeOnClick: false,
        onClick: () => {
          this.nextFormStep();
        }
      },
      {
        text: this.userFormMode === 'create' ? 'Create User' : 'Update User',
        type: 'primary',
        size: 'sm',
        class: 'btn--outline',
        icon: 'save',
        disabled: this.userForm.invalid || !this.emailAvailable,
        isVisible: this.currentFormStep === 4 && this.creationStatus === 'idle',
        closeOnClick: false,
        onClick: () => {
          this.saveUser();
        }
      },
      {
        text: 'Create Another User',
        type: 'primary',
        size: 'sm',
        class: 'btn--outline',
        icon: 'plus',
        isVisible: this.creationStatus === 'completed',
        closeOnClick: false,
        onClick: () => {
          this.openUserModal();
        }
      }
    ];
  }

  getBulkActionModalButtons(): ModalButton[] {
    const action = this.bulkActionForm.get('action')?.value;
    let title = 'Apply Changes';

    if (action === 'changeRole') title = 'Change Role';
    if (action === 'changeStatus') title = 'Change Status';
    if (action === 'delete') title = 'Delete Users';

    return [
      {
        text: 'Cancel',
        type: 'secondary',
        size: 'sm',
        class: 'btn--outline',
        icon: 'x',
        isVisible: true,
        closeOnClick: true
      },
      {
        text: title,
        type: action === 'delete' ? 'danger' : 'primary',
        size: 'sm',
        class: 'btn--outline',
        icon: action === 'delete' ? 'trash-2' : 'check',
        isVisible: true,
        closeOnClick: false,
        onClick: () => {
          this.executeBulkAction();
        }
      }
    ];
  }

  getBulkActionModalTitle(): string {
    const action = this.bulkActionForm.get('action')?.value;
    if (action === 'changeRole') return 'Change User Role';
    if (action === 'changeStatus') return 'Change User Status';
    if (action === 'delete') return 'Delete Users';
    return 'Bulk Action';
  }

  getPasswordErrorMessage(): string {
    const passwordControl = this.userForm.get('password');
    if (!passwordControl?.errors || !passwordControl.touched) return '';

    if (passwordControl.errors['required']) return 'Password is required';
    if (passwordControl.errors['minLength']) return 'Password must be at least 8 characters';
    if (passwordControl.errors['uppercase']) return 'Password must contain at least one uppercase letter';
    if (passwordControl.errors['lowercase']) return 'Password must contain at least one lowercase letter';
    if (passwordControl.errors['number']) return 'Password must contain at least one number';
    if (passwordControl.errors['special']) return 'Password must contain at least one special character';

    return '';
  }

  getConfirmPasswordErrorMessage(): string {
    const confirmPasswordControl = this.userForm.get('confirmPassword');
    if (!confirmPasswordControl?.errors || !confirmPasswordControl.touched) return '';

    if (confirmPasswordControl.errors['required']) return 'Please confirm your password';
    if (confirmPasswordControl.errors['passwordMismatch']) return 'Passwords do not match';

    return '';
  }

  getEmailErrorMessage(): string {
    const emailControl = this.userForm.get('email');
    if (!emailControl?.errors || !emailControl.touched) return '';

    if (emailControl.errors['required']) return 'Email is required';
    if (emailControl.errors['email']) return 'Please enter a valid email address';
    if (emailControl.errors['invalidEmailDomain']) return 'Email must include a valid domain (e.g., .com, .it)';
    if (emailControl.errors['emailTaken']) return 'This email is already in use';

    return '';
  }

  exportAsCSV(): void {
    this.toastService.info('Exporting as CSV...', 'Export');
    const csv = this.generateCSV(this.getCurrentViewUsers());
    this.downloadFile(csv, 'users.csv', 'text/csv');
  }

  exportAsExcel(): void {
    this.toastService.info('Exporting as Excel...', 'Export');
  }

  exportAsPDF(): void {
    this.toastService.info('Exporting as PDF...', 'Export');
  }

  private getCurrentViewUsers(): User[] {
    if (this.viewMode === 'table') {
      return this.tableView.paginatedUsers;
    } else if (this.viewMode === 'cards') {
      return this.cardsView.displayedUsers$.value;
    } else {
      return this.groupsView.allUsers;
    }
  }

  private generateCSV(users: User[]): string {
    const headers = ['First Name', 'Last Name', 'Email', 'Role', 'Status', 'Location'];
    const rows = users.map(u => [u.firstName, u.lastName, u.email, u.role, u.status, u.locations.join(';')]);
    return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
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
}