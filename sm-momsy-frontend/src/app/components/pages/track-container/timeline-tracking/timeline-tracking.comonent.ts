// timeline-tracking.component.ts
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';
import {
  TrackingEvent,
  EventType,
  getEventTypeIcon,
  formatRelativeTime
} from '../../../../models/tracking.model';
import { SkeletonComponent } from '../../../shared';

export interface TimelineItem {
  id: string;
  icon: string;
  iconVariant: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'secondary';
  title: string;
  time: string | Date;
  location?: string;
  description?: string;
  badges?: TimelineBadge[];
  metadata?: TimelineMetadata[];
  pulse?: boolean;
}

export interface TimelineBadge {
  label: string;
  variant: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'secondary';
  icon?: string;
}

export interface TimelineMetadata {
  icon: string;
  label: string;
  value: string;
}

@Component({
  selector: 'app-timeline-tracking',
  standalone: true,
  imports: [CommonModule, FeatherModule, SkeletonComponent],
  templateUrl: './timeline-tracking.component.html',
})
export class TimelineTrackingComponent {
  @Input() items: TimelineItem[] = [];
  @Input() compact: boolean = false;
  @Input() emptyMessage: string = 'No tracking events available';
  @Input() emptyIcon: string = 'package';
  @Input() showSkeleton: boolean = false;

  /**
   * Helper per convertire TrackingEvent in TimelineItem
   */
  static fromTrackingEvents(events: TrackingEvent[]): TimelineItem[] {
    return events
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .map(event => {
        // ✅ Guard per eventType undefined
        const eventType = event.eventType || 'UNKNOWN' as EventType;

        return {
          id: event.id || `event-${Date.now()}`, // ✅ Fallback per id
          icon: getEventTypeIcon(eventType),
          iconVariant: this.getEventVariant(eventType),
          title: event.description || 'Event',
          time: event.timestamp,
          location: event.location,
          description: this.buildDescription(event),
          badges: this.buildBadges(event),
          metadata: this.buildMetadata(event),
          pulse: this.isPulseEvent(event)
        };
      });
  }

  private static getEventVariant(eventType: EventType): TimelineItem['iconVariant'] {
    const variantMap: Record<EventType, TimelineItem['iconVariant']> = {
      'LOADED': 'primary',
      'DEPARTED': 'primary',
      'IN_TRANSIT': 'info',
      'ARRIVED_PORT': 'success',
      'IN_CUSTOMS': 'warning',
      'CUSTOMS_RELEASED': 'success',
      'OUT_FOR_DELIVERY': 'info',
      'DELIVERED': 'success',
      'DELAYED': 'danger',
      'ON_HOLD': 'warning',
      'RETURNED': 'danger',
      'UNKNOWN': 'secondary'
    };

    return variantMap[eventType] || 'secondary';
  }


  private static buildDescription(event: TrackingEvent): string | undefined {
    const parts: string[] = [];
    if (event.vessel) parts.push(`Vessel: ${event.vessel}`);
    if (event.voyage) parts.push(`Voyage: ${event.voyage}`);
    return parts.length > 0 ? parts.join(' • ') : undefined;
  }

  private static buildBadges(event: TrackingEvent): TimelineBadge[] {
    const badges: TimelineBadge[] = [];

    if (event.eventType === 'DELAYED') {
      badges.push({ label: 'Delayed', variant: 'danger', icon: 'alert-triangle' });
    }

    if (event.eventType === 'IN_CUSTOMS') {
      badges.push({ label: 'Customs', variant: 'warning', icon: 'shield' });
    }

    return badges;
  }

  private static buildMetadata(event: TrackingEvent): TimelineMetadata[] {
    const metadata: TimelineMetadata[] = [];

    if (event.vessel) {
      metadata.push({
        icon: 'anchor',
        label: 'Vessel',
        value: event.vessel
      });
    }

    if (event.voyage) {
      metadata.push({
        icon: 'compass',
        label: 'Voyage',
        value: event.voyage
      });
    }

    return metadata;
  }

  private static isPulseEvent(event: TrackingEvent): boolean {
    // Pulse per eventi recenti (ultime 24h)
    const eventTime = new Date(event.timestamp).getTime();
    const now = Date.now();
    const hoursDiff = (now - eventTime) / (1000 * 60 * 60);
    return hoursDiff < 24;
  }

  formatTime(time: string | Date): string {
    return formatRelativeTime(time);
  }

  getIconClasses(item: TimelineItem): string {
    const classes = [`timeline-tracking__item__icon--${item.iconVariant}`];
    if (item.pulse) classes.push('timeline-tracking__item__icon--pulse');
    return classes.join(' ');
  }

  trackByFn(index: number, item: TimelineItem): string {
    return item.id;
  }
}