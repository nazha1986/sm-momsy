// src/app/services/tracking.service.ts - REFACTORED & COMPLETE

import { Injectable } from '@angular/core';
import { Observable, map, catchError, throwError } from 'rxjs';
import { ClientsService } from '../clients/clients.service';
import {
  TrackingResponse,
  TrackingDetailResponse,
  TrackingEventResponse,
  TrackingAlertResponse,
  TrackingStatsResponse,
  CarrierResponse,
  CreateTrackingRequest as BackendCreateRequest,
  UpdateTrackingRequest as BackendUpdateRequest,
  PageResponse
} from '../clients/sm';
import {
  Tracking,
  TrackingEvent,
  TrackingAlert,
  TrackingStats,
  Carrier,
  TrackingSystemState,
  TrackingLifecycleState,
  mapTrackingResponse,
  mapTrackingDetailResponse,
  mapEventResponse,
  mapAlertResponse,
  mapCarrierResponse,
  mapStatsResponse
} from '../models/tracking.model';

export interface TrackingQueryParams {
  search?: string;
  carrierId?: string;
  systemState?: TrackingSystemState;
  lifecycleState?: TrackingLifecycleState;
  locationIds?: string[];
  createdFrom?: string;
  createdTo?: string;
  hasAlerts?: boolean;
  etaDays?: number;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDirection?: 'ASC' | 'DESC';
}

export interface PaginatedTrackingsResponse {
  trackings: Tracking[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  first: boolean;
  last: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class TrackingService {
  constructor(private clientsService: ClientsService) {}

  // ==================== GET ALL TRACKINGS ====================
  getAllTrackings(params?: TrackingQueryParams): Observable<PaginatedTrackingsResponse> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .getAllTrackings(
        params?.search,
        params?.carrierId,
        params?.systemState as any, // ✅ Cast to backend type
        params?.lifecycleState as any, // ✅ Cast to backend type
        params?.locationIds,
        params?.createdFrom,
        params?.createdTo,
        params?.hasAlerts,
        params?.etaDays,
        params?.page ?? 0,
        params?.size ?? 10,
        params?.sortBy,
        params?.sortDirection
      )
      .pipe(
        map(response => this.mapPageResponseToTrackings(response)),
        catchError(this.handleError)
      );
  }

  // ==================== GET SINGLE TRACKING ====================
  getTrackingById(id: string): Observable<Tracking> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .getTrackingById(id)
      .pipe(
        map(response => mapTrackingResponse(response)),
        catchError(this.handleError)
      );
  }

  // ==================== GET TRACKING DETAIL ====================
  getTrackingDetail(id: string): Observable<Tracking> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .getTrackingDetail(id)
      .pipe(
        map(detail => mapTrackingDetailResponse(detail)),
        catchError(this.handleError)
      );
  }

  // ==================== GET STATS ====================
  getTrackingStats(): Observable<TrackingStats> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .getTrackingStats()
      .pipe(
        map(response => mapStatsResponse(response)),
        catchError(this.handleError)
      );
  }

  // ==================== CREATE TRACKING ====================
  createTracking(request: BackendCreateRequest): Observable<Tracking> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .createTracking(request)
      .pipe(
        map(response => mapTrackingResponse(response)),
        catchError(this.handleError)
      );
  }

  // ==================== UPDATE TRACKING ====================
  updateTracking(id: string, updates: BackendUpdateRequest): Observable<Tracking> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .updateTracking(id, updates)
      .pipe(
        map(response => mapTrackingResponse(response)),
        catchError(this.handleError)
      );
  }

  // ==================== DELETE TRACKING ====================
  deleteTracking(id: string): Observable<void> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .deleteTracking(id)
      .pipe(
        map(() => void 0),
        catchError(this.handleError)
      );
  }

  // ==================== BULK OPERATIONS ====================
  bulkUpdateTrackings(
    trackingIds: string[],
    updates: BackendUpdateRequest
  ): Observable<{ success: number; failed: number }> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .bulkUpdateTrackings({
        trackingIds,
        updates
      })
      .pipe(
        map(result => ({
          success: Object.keys(result).length,
          failed: trackingIds.length - Object.keys(result).length
        })),
        catchError(this.handleError)
      );
  }

  bulkDeleteTrackings(trackingIds: string[]): Observable<{ success: number; failed: number }> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .bulkDeleteTrackings(trackingIds)
      .pipe(
        map(result => ({
          success: Object.keys(result).length,
          failed: trackingIds.length - Object.keys(result).length
        })),
        catchError(this.handleError)
      );
  }

  // ==================== SPECIFIC ACTIONS ====================
  pauseTracking(id: string, reason?: string): Observable<Tracking> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .pauseTracking(id, reason)
      .pipe(
        map(response => mapTrackingResponse(response)),
        catchError(this.handleError)
      );
  }

  resumeTracking(id: string): Observable<Tracking> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .resumeTracking(id)
      .pipe(
        map(response => mapTrackingResponse(response)),
        catchError(this.handleError)
      );
  }

  completeTracking(id: string, notes?: string): Observable<Tracking> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .completeTracking(id, notes)
      .pipe(
        map(response => mapTrackingResponse(response)),
        catchError(this.handleError)
      );
  }

  refreshTracking(id: string): Observable<Tracking> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .refreshTracking(id)
      .pipe(
        map(response => mapTrackingResponse(response)),
        catchError(this.handleError)
      );
  }

  // ==================== ALERTS ====================
  getActiveAlerts(params?: { limit?: number }): Observable<TrackingAlert[]> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .getActiveAlerts(params?.limit)
      .pipe(
        map(alerts => alerts.map(a => mapAlertResponse(a))),
        catchError(this.handleError)
      );
  }

  resolveAlert(alertId: string): Observable<void> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .resolveAlert(alertId)
      .pipe(
        map(() => void 0),
        catchError(this.handleError)
      );
  }

  markAlertAsRead(alertId: string): Observable<void> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .markAlertAsRead(alertId)
      .pipe(
        map(() => void 0),
        catchError(this.handleError)
      );
  }

  // ==================== ARRIVING SOON ====================
  getArrivingSoon(params?: { daysThreshold?: number; limit?: number }): Observable<Tracking[]> {
    return this.clientsService
      .getSMAppClient()
      .trackContainer
      .getArrivingSoon(params?.daysThreshold, params?.limit)
      .pipe(
        map(trackings => trackings.map(t => mapTrackingResponse(t))),
        catchError(this.handleError)
      );
  }

  // ==================== CARRIERS ====================
getAllCarriers(): Observable<Carrier[]> {
    return this.clientsService
      .getSMAppClient()
      .carrier
      .getAllCarriers()
      .pipe(
        map(carriers => carriers.map(c => mapCarrierResponse(c))),
        catchError(this.handleError)
      );
  }

  getActiveCarriers(): Observable<Carrier[]> {
    return this.clientsService
      .getSMAppClient()
      .carrier
      .getActiveCarriers()
      .pipe(
        map(carriers => carriers.map(c => mapCarrierResponse(c))),
        catchError(this.handleError)
      );
  }

  // ==================== PRIVATE MAPPING METHODS ====================

  /**
   * ✅ Map PageResponse to PaginatedTrackingsResponse
   */
  private mapPageResponseToTrackings(pageResponse: PageResponse): PaginatedTrackingsResponse {
    const trackings = (pageResponse.content || []).map(item =>
      mapTrackingResponse(item as TrackingResponse)
    );

    return {
      trackings,
      totalElements: pageResponse.totalElements || 0,
      totalPages: pageResponse.totalPages || 0,
      currentPage: pageResponse.pageNumber || 0,
      pageSize: pageResponse.pageSize || 10,
      first: pageResponse.first ?? true,
      last: pageResponse.last ?? false
    };
  }

  /**
   * ✅ Error handler
   */
  private handleError(error: any): Observable<never> {
    console.error('TrackingService Error:', error);
    return throwError(() => error);
  }
}