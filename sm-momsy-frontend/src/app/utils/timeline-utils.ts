// src/app/utils/timeline-utils.ts - ENHANCED

import { EventType, AlertSeverity, TrackingStatus, CarrierRawEvent } from '../models/tracking.model';

export class TimelineUtils {
  
  /**
   * Wrap ANY carrier raw data into our standardized structure
   * This is carrier-agnostic and works with ANY format
   */
  static wrapCarrierRawData(rawData: any, carrierCode: string): CarrierRawEvent {
    const wrapped: CarrierRawEvent = {
      id: this.extractField(rawData, ['eventId', 'id', 'event_id']) || this.generateId(),
      timestamp: this.extractTimestamp(rawData),
      carrierEventType: this.extractField(rawData, ['eventType', 'eventCode', 'event_type', 'status', 'type']) || 'UNKNOWN',
      carrierMessage: this.extractField(rawData, ['description', 'message', 'eventDescription', 'status_description']) || '',
      carrierLocation: this.extractLocation(rawData),
      vesselName: this.extractField(rawData, ['vessel.name', 'vesselName', 'transport.vessel', 'vessel']),
      voyageNumber: this.extractField(rawData, ['vessel.voyage', 'voyageNumber', 'transport.voyage', 'voyage']),
      containerNumber: this.extractField(rawData, ['containerNumber', 'container', 'container_number']),
      bookingNumber: this.extractField(rawData, ['bookingNumber', 'booking', 'booking_number']),
      metadata: this.extractMetadata(rawData, carrierCode),
      rawData: rawData
    };

    return wrapped;
  }

  /**
   * Extract field using multiple possible paths
   */
  private static extractField(obj: any, paths: string[]): any {
    for (const path of paths) {
      const value = this.getNestedValue(obj, path);
      if (value !== undefined && value !== null) return value;
    }
    return undefined;
  }

  /**
   * Get nested value from object using dot notation
   */
  private static getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, prop) => current?.[prop], obj);
  }

  /**
   * Extract timestamp from various formats
   */
  private static extractTimestamp(rawData: any): Date {
    const timestampField = this.extractField(rawData, [
      'timestamp', 'eventTime', 'event_time', 'date', 'datetime', 'created_at'
    ]);
    
    if (timestampField) {
      const date = new Date(timestampField);
      if (!isNaN(date.getTime())) return date;
    }
    
    return new Date();
  }

  /**
   * Extract location from various structures
   */
  private static extractLocation(rawData: any): string | undefined {
    // Try direct location field
    const directLocation = this.extractField(rawData, [
      'location', 'place', 'port', 'terminal', 'facility'
    ]);
    
    if (typeof directLocation === 'string') return directLocation;
    
    // Try nested location.name
    const locationObj = this.extractField(rawData, ['location', 'place', 'port']);
    if (locationObj && typeof locationObj === 'object') {
      return locationObj.name || locationObj.code || locationObj.description;
    }
    
    return undefined;
  }

  /**
   * Extract metadata - carrier-agnostic
   */
  private static extractMetadata(rawData: any, carrierCode: string): Array<{ key: string; value: any; type?: 'text' | 'badge' | 'link' }> {
    const metadata: Array<{ key: string; value: any; type?: 'text' | 'badge' | 'link' }> = [];
    
    // Common fields to extract
    const fieldsToExtract = [
      { paths: ['equipmentStatus', 'containerStatus', 'status'], label: 'Equipment Status', type: 'badge' as const },
      { paths: ['transportMode', 'transport.type', 'mode'], label: 'Transport Mode', type: 'badge' as const },
      { paths: ['terminal', 'facility.name', 'port'], label: 'Terminal/Facility', type: 'text' as const },
      { paths: ['emptyIndicator', 'empty', 'is_empty'], label: 'Empty Container', type: 'badge' as const },
      { paths: ['location.code', 'portCode', 'port_code'], label: 'Location Code', type: 'badge' as const },
      { paths: ['vessel.imo', 'imo', 'imo_number'], label: 'IMO Number', type: 'text' as const },
      { paths: ['containerCondition', 'condition'], label: 'Condition', type: 'badge' as const }
    ];

    for (const field of fieldsToExtract) {
      const value = this.extractField(rawData, field.paths);
      if (value !== undefined && value !== null) {
        metadata.push({
          key: field.label,
          value: this.formatMetadataValue(value),
          type: field.type
        });
      }
    }

    // Extract coordinates if available
    const coordinates = this.extractField(rawData, ['location.coordinates', 'coordinates', 'gps']);
    if (coordinates && coordinates.lat && coordinates.lon) {
      metadata.push({
        key: 'Coordinates',
        value: `${coordinates.lat.toFixed(4)}, ${coordinates.lon.toFixed(4)}`,
        type: 'text'
      });
    }

    // Carrier-specific fields
    if (carrierCode === 'MAEU') {
      const facilityType = this.extractField(rawData, ['facility.type']);
      if (facilityType) {
        metadata.push({ key: 'Facility Type', value: facilityType, type: 'badge' });
      }
    } else if (carrierCode === 'MSCU') {
      const terminal = this.extractField(rawData, ['terminal']);
      if (terminal) {
        metadata.push({ key: 'Terminal', value: terminal, type: 'text' });
      }
    }

    return metadata;
  }

  /**
   * Format metadata value for display
   */
  private static formatMetadataValue(value: any): string {
    if (typeof value === 'boolean') {
      return value ? 'Yes' : 'No';
    }
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
  }

  /**
   * Generate unique ID
   */
  private static generateId(): string {
    return `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Format carrier event type to readable string
   */
  static formatCarrierEventType(carrierEventType?: string): string {
    if (!carrierEventType) return 'Event';
    
    return carrierEventType
      .replace(/_/g, ' ')
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  /**
   * Get event icon
   */
  static getEventIcon(eventType: EventType | string): string {
    const iconMap: Record<string, string> = {
      'DEPARTED': 'anchor',
      'IN_TRANSIT': 'truck',
      'ARRIVED_PORT': 'map-pin',
      'IN_CUSTOMS': 'shield',
      'CUSTOMS_RELEASED': 'check-circle',
      'OUT_FOR_DELIVERY': 'package',
      'DELIVERED': 'check',
      'DELAYED': 'alert-triangle',
      'ON_HOLD': 'pause-circle',
      'GATE_IN': 'log-in',
      'GATE_OUT': 'log-out',
      'VESSEL_DEPARTURE': 'anchor',
      'VESSEL_ARRIVAL': 'map-pin',
      'LOAD': 'upload',
      'DISCHARGE': 'download',
    };
    
    return iconMap[eventType] || 'circle';
  }

  /**
   * Get variant color based on severity/status
   */
  static getVariantColor(
    severity?: AlertSeverity,
    status?: TrackingStatus,
    eventType?: EventType
  ): 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'secondary' {
    if (severity) {
      const severityMap: Record<AlertSeverity, 'info' | 'warning' | 'danger'> = {
        'INFO': 'info',
        'WARNING': 'warning',
        'ERROR': 'danger',
        'CRITICAL': 'danger'
      };
      return severityMap[severity];
    }

    if (status) {
      const statusMap: Record<string, 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'secondary'> = {
        'ACTIVE': 'primary',
        'COMPLETED': 'success',
        'DELIVERED': 'success',
        'DELAYED': 'warning',
        'ERROR': 'danger',
      };
      return statusMap[status] || 'secondary';
    }

    return 'secondary';
  }

  /**
   * Get timeline item class
   */
  static getTimelineItemClass(eventType: EventType | string, status?: TrackingStatus): string {
    const mapping: Record<string, string> = {
      'DEPARTED': 'timeline-progress__item--completed',
      'IN_TRANSIT': 'timeline-progress__item--current',
      'ARRIVED_PORT': 'timeline-progress__item--completed',
      'DELIVERED': 'timeline-progress__item--completed',
      'DELAYED': 'timeline-progress__item--error',
      'ON_HOLD': 'timeline-progress__item--error',
    };
    
    return mapping[eventType] || '';
  }

  /**
   * Get carrier event severity for styling
   */
  static getCarrierEventSeverity(eventType?: string): 'success' | 'info' | 'warning' | 'danger' {
    if (!eventType) return 'info';
    
    const eventLower = eventType.toLowerCase();
    
    if (eventLower.includes('delivered') || eventLower.includes('completed') || eventLower.includes('released')) {
      return 'success';
    }
    
    if (eventLower.includes('delay') || eventLower.includes('pending') || eventLower.includes('hold')) {
      return 'warning';
    }
    
    if (eventLower.includes('error') || eventLower.includes('failed') || eventLower.includes('rejected')) {
      return 'danger';
    }
    
    return 'info';
  }
}