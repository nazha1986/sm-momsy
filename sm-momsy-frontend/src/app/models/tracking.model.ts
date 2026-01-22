// src/app/models/tracking.model.ts - FIXED
import {
  TrackingResponse,
  TrackingDetailResponse,
  TrackingEventResponse,
  TrackingAlertResponse,
  TrackingStatsResponse,
  CarrierResponse,
  CreateTrackingRequest as BackendCreateRequest,
  UpdateTrackingRequest as BackendUpdateRequest,
  PortResponse,
  PortRequest,
  LocationResponse,
  TrackingProgressResponse
} from '../clients/sm';

// ==================== RE-EXPORT BACKEND ENUMS ====================
export type TrackingLifecycleState = TrackingResponse.LifecycleStateEnum;
export type TrackingSystemState = TrackingResponse.SystemStateEnum;
export type TrackingExceptionState = TrackingResponse.ExceptionStateEnum;
export type EventType = TrackingEventResponse.EventTypeEnum;
export type AlertSeverity = TrackingAlertResponse.SeverityEnum;
export type AlertType = TrackingAlertResponse.AlertTypeEnum;

// ==================== FRONTEND-ONLY TYPES ====================
export type NotificationChannel = 'EMAIL' | 'WHATSAPP' | 'SMS' | 'IN_APP';

export interface NotificationConfig {
  channels: NotificationChannel[];
  triggers: {
    statusChange: boolean;
    etaImminent: boolean;
    delays: boolean;
    allUpdates: boolean;
  };
  emails?: string[];
  phones?: string[];
  whatsappNumbers?: string[];
}

export interface TrackingConfig {
  maxDurationDays: number;
  checkFrequency: number;
  checkSchedule: string[];
  notifications: NotificationConfig;
}

// ==================== CARRIER RAW EVENT ====================
export interface CarrierRawEvent {
  id: string;
  timestamp: Date;
  carrierEventType: string;
  carrierMessage: string;
  carrierLocation?: string;
  vesselName?: string;
  voyageNumber?: string;
  containerNumber?: string;
  bookingNumber?: string;
  metadata: Array<{
    key: string;
    value: any;
    type?: 'text' | 'badge' | 'link';
  }>;
  rawData: any;
}

// ==================== TRACKING MODEL ====================
/**
 * ✅ Tracking extends TrackingResponse
 */
export interface Tracking extends TrackingResponse {
  // ✅ Frontend-only date conversions
  createdAt_date: Date;
  updatedAt_date: Date;
  expiresAt_date: Date;
  lastPollAt_date?: Date;
  completedAt_date?: Date;
  containerLoadDatetime_date?: Date;
  currentETA?: Date;
  originalETA?: Date;

  // ✅ Frontend relationships
  events?: TrackingEvent[];
  alerts?: TrackingAlert[];

  // ✅ Frontend computed getters
  readonly trackingId: string;
  readonly carrierId: string;
  readonly carrierName: string;
  readonly origin: string | undefined;
  readonly destination: string | undefined;
  readonly progressPercentage: number;
  readonly status: string;
  readonly lastUpdate?: Date;
  readonly failedAttempts: number;
  readonly lastError?: string;
  readonly lastErrorDate?: Date;
}

// ==================== TRACKING EVENT MODEL ====================
export interface TrackingEvent extends TrackingEventResponse {
  timestamp: Date;
  createdAt_date: Date;
  readonly trackingId: string;
  readonly location: string | undefined;
  readonly vessel: string | undefined;
  readonly voyage: string | undefined;
  carrierRawEvent?: CarrierRawEvent;
}

// ==================== TRACKING ALERT MODEL ====================
export interface TrackingAlert extends TrackingAlertResponse {
  createdAt_date: Date;
  resolvedAt_date?: Date;
  readonly type: AlertType;
}

// ==================== TRACKING STATS ====================
export interface TrackingStats extends TrackingStatsResponse {
  arrivingIn10Days?: number;
  unresolvedAlerts?: number;
  criticalAlerts?: number;
}

// ==================== CARRIER MODEL ====================
export interface Carrier extends CarrierResponse {
  logo?: string;
  website?: string;
  supportedTypes?: ('CONTAINER' | 'AWB' | 'BL')[];
  apiStatus?: 'AVAILABLE' | 'UNAVAILABLE' | 'DEGRADED';
}

// ==================== REQUEST TYPES ====================
export type CreateTrackingRequest = BackendCreateRequest;
export type UpdateTrackingRequest = BackendUpdateRequest;

// ==================== FILTERS ====================
export interface TrackingFilters {
  search: string;
  carrierId: string;
  status: string;
  dateFrom?: Date;
  dateTo?: Date;
  etaDays?: number;
  hasAlerts?: boolean;
}

export interface AppliedFilter {
  key: string;
  label: string;
  value: any;
}

export type TrackingStatus = string;

// ==================== MAPPING FUNCTIONS ====================

export function mapTrackingResponse(response: TrackingResponse): Tracking {
  const tracking: Tracking = {
    ...response,
    createdAt_date: parseDate(response.createdAt) || new Date(),
    updatedAt_date: parseDate(response.updatedAt) || new Date(),
    expiresAt_date: parseDate(response.expiresAt) || new Date(),
    lastPollAt_date: parseDate(response.lastPollAt),
    completedAt_date: parseDate(response.completedAt),
    containerLoadDatetime_date: parseDate(
      response.progress?.containerLoadDatetime || response.containerLoadDatetime
    ),
    currentETA: parseDate(response.progress?.estimatedArrival || response.currentEta),
    originalETA: parseDate(response.originalEta),
    events: [],
    alerts: [],
    get trackingId() {
      return this.trackingNumber || '';
    },
    get carrierId() {
      return this.carrier?.id || '';
    },
    get carrierName() {
      return this.carrier?.name || '';
    },
    get origin() {
      return this.progress?.originPort?.portName || this.originPort?.portName;
    },
    get destination() {
      return this.progress?.destinationPort?.portName || this.destinationPort?.portName;
    },
    get progressPercentage() {
      return computeProgressPercentage(this);
    },
    get status() {
      return computeStatus(this);
    },
    get lastUpdate() {
      return this.lastPollAt_date || this.updatedAt_date;
    },
    get failedAttempts() {
      return 0;
    },
    get lastError() {
      return undefined;
    },
    get lastErrorDate() {
      return undefined;
    }
  };

  return tracking;
}

export function mapTrackingDetailResponse(detail: TrackingDetailResponse): Tracking {
  const tracking = mapTrackingResponse(detail.tracking!);

  if (detail.events?.length) {
    tracking.events = detail.events.map(e => mapEventResponse(e, tracking.id!));
  }

  if (detail.alerts?.length) {
    tracking.alerts = detail.alerts.map(a => mapAlertResponse(a));
  }

  return tracking;
}

export function mapEventResponse(event: TrackingEventResponse, trackingId: string): TrackingEvent {
  return {
    ...event,
    timestamp: parseDate(event.eventTimestamp) || new Date(),
    createdAt_date: parseDate(event.createdAt) || new Date(),
    get trackingId() {
      return trackingId;
    },
    get location() {
      return event.locationName;
    },
    get vessel() {
      return event.vesselName;
    },
    get voyage() {
      return event.voyageNumber;
    }
  };
}

export function mapAlertResponse(alert: TrackingAlertResponse): TrackingAlert {
  return {
    ...alert,
    createdAt_date: parseDate(alert.createdAt) || new Date(),
    resolvedAt_date: parseDate(alert.resolvedAt),
    get type() {
      return alert.alertType!;
    }
  };
}

export function mapCarrierResponse(carrier: CarrierResponse): Carrier {
  return {
    ...carrier,
    logo: carrier.logoUrl,
    supportedTypes: ['CONTAINER'],
    apiStatus: carrier.apiEnabled ? 'AVAILABLE' : 'UNAVAILABLE'
  };
}

export function mapStatsResponse(stats: TrackingStatsResponse): TrackingStats {
  return {
    ...stats,
    arrivingIn10Days: 0,
    unresolvedAlerts: stats.totalAlerts,
    criticalAlerts: 0
  };
}

// ==================== PROGRESS CALCULATION ====================

function computeProgressPercentage(tracking: Tracking): number {
  if (tracking.progress?.overallProgress !== undefined) {
    return clamp(tracking.progress.overallProgress, 0, 100);
  }

  if (tracking.progress?.containerLoadDatetime && tracking.progress?.estimatedArrival) {
    const start = new Date(tracking.progress.containerLoadDatetime).getTime();
    const end = new Date(tracking.progress.estimatedArrival).getTime();
    const now = Date.now();

    if (end > start) {
      const progress = ((now - start) / (end - start)) * 100;
      return clamp(Math.round(progress), 0, 100);
    }
  }

  return estimateFromLifecycle(tracking.lifecycleState);
}

function estimateFromLifecycle(state?: TrackingLifecycleState): number {
  if (!state) return 0;

  const stateProgress: { [key: string]: number } = {
    'CREATED': 5,
    'PENDING_DATA': 10,
    'CARRIER_UNAVAILABLE': 10,
    'BOOKING_CONFIRMED': 15,
    'LOADED': 20,
    'DEPARTED': 30,
    'IN_TRANSIT': 50,
    'ARRIVED_AT_PORT': 75,
    'CUSTOMS_CLEARANCE': 85,
    'OUT_FOR_DELIVERY': 95,
    'DELIVERED': 100,
    'CANCELLED': 0,
    'LOST': 0
  };

  return stateProgress[state] || 50;
}

function computeStatus(tracking: Tracking): string {
  if (tracking.lifecycleState === 'DELIVERED') return 'COMPLETED';
  if (tracking.systemState === 'TRACKING_PAUSED') return 'PAUSED';
  if (tracking.systemState === 'NO_DATA_AVAILABLE') return 'ERROR';
  if (tracking.systemState === 'TRACKING_ACTIVE') return 'ACTIVE';

  if (tracking.expiresAt) {
    const expiryDate = new Date(tracking.expiresAt);
    if (expiryDate < new Date()) return 'EXPIRED';
  }

  return tracking.lifecycleState || 'ACTIVE';
}

// ==================== UTILITY FUNCTIONS ====================

function parseDate(dateString?: string): Date | undefined {
  if (!dateString) return undefined;
  const date = new Date(dateString);
  return isNaN(date.getTime()) ? undefined : date;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

// ==================== STATUS HELPERS ====================

export function getStatusLabel(
  lifecycleState?: TrackingLifecycleState,
  systemState?: TrackingSystemState
): string {
  const state = systemState || lifecycleState;
  if (!state) return 'Unknown';

  return state
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, l => l.toUpperCase());
}

export function getStatusColor(
  lifecycleState?: TrackingLifecycleState,
  systemState?: TrackingSystemState
): 'success' | 'warning' | 'danger' | 'info' | 'secondary' {
  if (systemState === 'TRACKING_PAUSED') return 'warning';
  if (systemState === 'NO_DATA_AVAILABLE') return 'danger';
  if (systemState === 'TRACKING_ACTIVE') return 'success';

  const colorMap: { [key: string]: 'success' | 'warning' | 'danger' | 'info' } = {
    'DELIVERED': 'success',
    'IN_TRANSIT': 'success',
    'DEPARTED': 'info',
    'CUSTOMS_CLEARANCE': 'warning',
    'CANCELLED': 'danger',
    'LOST': 'danger'
  };

  return lifecycleState ? (colorMap[lifecycleState] || 'secondary') : 'secondary';
}

export function getStatusType(
  status: string
): 'pending-active' | 'warning' | 'inactive' | 'paused' | 'info' | 'completed' {
  const typeMap: { [key: string]: 'pending-active' | 'warning' | 'inactive' | 'paused' | 'info' | 'completed' } = {
    'ACTIVE': 'pending-active',
    'TRACKING_ACTIVE': 'pending-active',
    'PAUSED': 'paused',
    'TRACKING_PAUSED': 'paused',
    'COMPLETED': 'completed',
    'DELIVERED': 'completed',
    'EXPIRED': 'warning',
    'ERROR': 'inactive',
    'NO_DATA_AVAILABLE': 'inactive',
    'IN_TRANSIT': 'pending-active',
    'DEPARTED': 'pending-active'
  };

  return typeMap[status] || 'inactive';
}

// ==================== DATE UTILITIES ====================

export function getDaysActive(tracking: Tracking): number {
  const now = Date.now();
  const created = tracking.createdAt_date.getTime();
  return Math.floor((now - created) / (1000 * 60 * 60 * 24));
}

export function getDaysUntilExpiry(tracking: Tracking): number {
  const now = Date.now();
  const expires = tracking.expiresAt_date.getTime();
  return Math.floor((expires - now) / (1000 * 60 * 60 * 24));
}

export function getDaysUntilArrival(tracking: Tracking): number | null {
  const eta = tracking.progress?.estimatedArrival || tracking.currentEta;
  if (!eta) return null;

  const now = Date.now();
  const etaTime = new Date(eta).getTime();
  return Math.floor((etaTime - now) / (1000 * 60 * 60 * 24));
}

export function isEtaImminent(tracking: Tracking, days: number = 7): boolean {
  const daysUntil = getDaysUntilArrival(tracking);
  return daysUntil !== null && daysUntil >= 0 && daysUntil <= days;
}

export function getProgressPercentage(tracking: Tracking): number {
  if (tracking.progress?.overallProgress !== undefined) {
    return Math.round(tracking.progress.overallProgress);
  }
  return tracking.progressPercentage;
}

export function formatRelativeTime(date?: Date | string): string {
  if (!date) return 'No updates';

  const now = Date.now();
  const then = new Date(date).getTime();
  const diffMs = now - then;
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Date(then).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

export function formatETA(dateString?: Date | string): string {
  if (!dateString) return 'TBD';

  const date = new Date(dateString);
  const now = new Date();
  const diffDays = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return 'Overdue';
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays <= 7) return `${diffDays}d`;

  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short'
  });
}

// ==================== EVENT HELPERS ====================

export function getEventTypeIcon(eventType: EventType | string): string {
  const iconMap: { [key: string]: string } = {
    'LOADED': 'upload',
    'DEPARTED': 'anchor',
    'IN_TRANSIT': 'truck',
    'ARRIVED_PORT': 'map-pin',
    'IN_CUSTOMS': 'shield',
    'CUSTOMS_RELEASED': 'check-circle',
    'OUT_FOR_DELIVERY': 'package',
    'DELIVERED': 'check',
    'DELAYED': 'alert-triangle',
    'ON_HOLD': 'pause-circle',
    'RETURNED': 'corner-up-left',
    'UNKNOWN': 'help-circle'
  };

  return iconMap[eventType] || 'circle';
}

export function getAlertSeverityColor(severity: AlertSeverity | string): 'info' | 'warning' | 'danger' {
  const colorMap: { [key: string]: 'info' | 'warning' | 'danger' } = {
    'INFO': 'info',
    'WARNING': 'warning',
    'ERROR': 'danger',
    'CRITICAL': 'danger'
  };

  return colorMap[severity] || 'info';
}

// ==================== PORT HELPERS ====================

export function convertPortsToCreatableOptions(ports: PortResponse[]): any[] {
  return ports.map(port => ({
    label: `${port.portName} - ${port.countryName}`,
    value: port.portNumber!,
    group: port.countryName!,
    isCustom: false,
    data: port
  }));
}