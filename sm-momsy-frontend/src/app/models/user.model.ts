// src/app/models/user.model.ts - REFACTORED

// ✅ Usa i tipi dal backend generato invece di duplicarli
import { 
  UserResponse,
  EnumResponseUserRole, 
  EnumResponseUserStatus,
  EnumResponseLanguage,
  LocationResponse,
  LocalTime
} from '../clients/sm';

// ✅ Types mappati dal backend
export type UserRole = 'ADMIN' | 'OPERATOR' | 'VIEWER';
export type UserStatus = 'ACTIVE' | 'DISABLED';
export type Location = 'ITALY' | 'UAE' | 'BELGIUM';
export type Language = 'IT' | 'EN';
export type ResourceAction = 'view' | 'create' | 'edit' | 'delete';
export type SystemResource = 'users' | 'orders' | 'track_container' | 'dashboard' | 'clients' | 'products' | 'profile' | 'bills' | 'audit';

// ✅ Permissions structure
export interface ResourcePermissions {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
}

export interface UserPermissions {
  users?: ResourcePermissions;
  orders?: ResourcePermissions;
  track_container?: ResourcePermissions;
  dashboard?: ResourcePermissions;
  clients?: ResourcePermissions;
  products?: ResourcePermissions;
  profile?: ResourcePermissions;
  bills?: ResourcePermissions;
  audit?: ResourcePermissions;
}

// ✅ User interface - frontend model
export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  whatsappPhone?: string;
  role: UserRole;
  status: UserStatus;
  locations: Location[];
  language: Language;
  permissions: UserPermissions;
  emailNotifications: boolean;
  whatsappNotifications: boolean;
  inAppNotifications: boolean;
  notificationStartTime?: LocalTime;
  notificationEndTime?: LocalTime;
  lastLogin?: Date;
  lastPasswordChange?: Date;
  lastLoginIp?: string;
  failedAttempts: number;
  createdAt: Date;
  createdBy: string;
  updatedAt: Date;
  updatedBy: string;
  avatar?: string;
}

// ✅ Stats interface
export interface UserStats {
  totalActive: number;
  roleBreakdown: {
    admin: number;
    operator: number;
    viewer: number;
  };
  onlineNow: number;
  last24Hours: number;
  inactiveOver30Days: number;
  securityAlerts: number;
  lastYear: number;
}

// ✅ Filters for UI
export interface UserFilters {
  search: string;
  role: string;
  status: string;
  location: string;
}

export interface AppliedFilter {
  key: string;
  label: string;
  value: string;
}

// ✅ System resources definition
export interface SystemResourceDefinition {
  key: SystemResource;
  label: string;
  description: string;
  icon: string;
}

export const SYSTEM_RESOURCES: SystemResourceDefinition[] = [
  { key: 'users', label: 'Users', description: 'User management and permissions', icon: 'users' },
  { key: 'orders', label: 'Orders', description: 'Order processing and tracking', icon: 'package' },
  { key: 'track_container', label: 'Track Container', description: 'Container tracking and logistics', icon: 'truck' },
  { key: 'dashboard', label: 'Dashboard', description: 'Dashboard access', icon: 'home' },
  { key: 'clients', label: 'Clients', description: 'Client management', icon: 'briefcase' },
  { key: 'products', label: 'Products', description: 'Product catalog', icon: 'box' },
  { key: 'profile', label: 'Profile', description: 'User profile', icon: 'user' },
  { key: 'bills', label: 'Bills', description: 'Billing and invoices', icon: 'file-text' },
  { key: 'audit', label: 'Audit', description: 'Audit Logs', icon: 'activity' }

];

// ✅ Default permissions by role
export const DEFAULT_PERMISSIONS_BY_ROLE: Record<UserRole, UserPermissions> = {
  ADMIN: {
    users: { view: true, create: true, edit: true, delete: true },
    orders: { view: true, create: true, edit: true, delete: true },
    track_container: { view: true, create: true, edit: true, delete: true },
    dashboard: { view: true, create: true, edit: true, delete: true },
    clients: { view: true, create: true, edit: true, delete: true },
    products: { view: true, create: true, edit: true, delete: true },
    profile: { view: true, create: true, edit: true, delete: true },
    bills: { view: true, create: true, edit: true, delete: true },
    audit: { view: true, create: false, edit: false, delete: false },

  },
  OPERATOR: {
    users: { view: false, create: false, edit: false, delete: false },
    orders: { view: true, create: true, edit: true, delete: false },
    track_container: { view: true, create: true, edit: true, delete: false },
    dashboard: { view: true, create: true, edit: true, delete: false },
    clients: { view: true, create: true, edit: true, delete: false },
    products: { view: true, create: false, edit: true, delete: false },
    profile: { view: true, create: true, edit: true, delete: false },
    bills: { view: true, create: true, edit: true, delete: false },
    audit: { view: false, create: false, edit: false, delete: false },

  },
  VIEWER: {
    users: { view: false, create: false, edit: false, delete: false },
    orders: { view: true, create: false, edit: false, delete: false },
    track_container: { view: true, create: false, edit: false, delete: false },
    dashboard: { view: true, create: false, edit: false, delete: false },
    clients: { view: true, create: false, edit: false, delete: false },
    products: { view: true, create: false, edit: false, delete: false },
    profile: { view: true, create: false, edit: false, delete: false },
    bills: { view: true, create: false, edit: false, delete: false },
    audit: { view: false, create: false, edit: false, delete: false },

  }
};

// ✅ Helper functions
export function createEmptyPermissions(): UserPermissions {
  return {
    users: { view: false, create: false, edit: false, delete: false },
    orders: { view: false, create: false, edit: false, delete: false },
    track_container: { view: false, create: false, edit: false, delete: false },
    dashboard: { view: false, create: false, edit: false, delete: false },
    clients: { view: false, create: false, edit: false, delete: false },
    products: { view: false, create: false, edit: false, delete: false },
    profile: { view: false, create: false, edit: false, delete: false },
    bills: { view: false, create: false, edit: false, delete: false },
    audit: { view: false, create: false, edit: false, delete: false },
  };
}

export function hasPermission(
  user: User,
  resource: SystemResource,
  action: ResourceAction
): boolean {
  return user.permissions[resource]?.[action] ?? false;
}

// ✅ Location options for dropdown (ora popolate dinamicamente da EnumsService)
export interface LocationOption {
  id: string;
  label: string;
  value: Location;
  flag: string;
}

// ✅ Hardcoded flags (EnumsService non fornisce flags)
export const LOCATION_FLAGS: Record<Location, string> = {
  'ITALY': '🇮🇹',
  'UAE': '🇦🇪',
  'BELGIUM': '🇧🇪'
};

// ✅ Helper per creare location options da LocationResponse[]
export function mapLocationsToOptions(locations: LocationResponse[]): LocationOption[] {
  return locations.map(loc => ({
    id: loc.id || '',
    label: loc.name || loc.code || '',
    value: loc.code as Location,
    flag: LOCATION_FLAGS[loc.code as Location] || '🌍'
  }));
}