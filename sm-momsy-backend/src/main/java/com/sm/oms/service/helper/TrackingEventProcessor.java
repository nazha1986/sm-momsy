// src/main/java/com/sm/oms/service/helper/TrackingEventProcessor.java
package com.sm.oms.service.helper;

import com.sm.oms.domain.entity.Port;
import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.domain.entity.TrackingEvent;
import com.sm.oms.domain.entity.enums.EventType;
import com.sm.oms.domain.repository.TrackingEventRepository;
import com.sm.oms.integration.model.StandardizedTrackingData;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Component
@RequiredArgsConstructor
public class TrackingEventProcessor {

    private final TrackingEventRepository eventRepository;

    /**
     * ✅ Process events with deduplication and return count
     */
    public int processEventsWithDeduplication(
        TrackingContainer tracking,
        List<StandardizedTrackingData.StandardizedEvent> newEvents
    ) {
        // Get existing events
        List<TrackingEvent> existingEvents = eventRepository
            .findByTrackingIdOrderByTimestampDesc(tracking.getId());

        Set<String> existingEventKeys = existingEvents.stream()
            .map(e -> createEventKey(
                e.getEventTimestamp(),
                e.getEventType(),
                e.getLocationName(),
                e.getDescription()
            ))
            .collect(Collectors.toSet());

        int addedCount = 0;

        for (StandardizedTrackingData.StandardizedEvent stdEvent : newEvents) {
            String eventKey = createEventKey(
                stdEvent.getEventTimestamp(),
                stdEvent.getEventType(),
                stdEvent.getLocationName(),
                stdEvent.getDescription()
            );

            if (existingEventKeys.contains(eventKey)) {
                log.debug("⏭️ Skipping duplicate event: {} at {}",
                    stdEvent.getEventType(), stdEvent.getLocationName());
                continue;
            }

            // Fix: Convert ARRIVED_PORT to IN_TRANSIT for intermediate ports
            EventType finalEventType = stdEvent.getEventType();
            String finalDescription = stdEvent.getDescription();

            if (finalEventType == EventType.ARRIVED_PORT) {
                boolean isDestination = isLocationAtDestination(
                    stdEvent.getLocationName(),
                    tracking.getDestinationPortEntity()
                );

                if (!isDestination) {
                    finalEventType = EventType.IN_TRANSIT;
                    finalDescription = "Vessel arrived at intermediate port: " +
                        stdEvent.getLocationName();
                    log.debug("🔄 Converting ARRIVED_PORT to IN_TRANSIT for intermediate port");
                }
            }

            TrackingEvent event = new TrackingEvent();
            event.setTracking(tracking);
            event.setEventType(finalEventType != null ? finalEventType : EventType.UNKNOWN);
            event.setEventTimestamp(stdEvent.getEventTimestamp());
            event.setDescription(finalDescription);
            event.setLocationName(stdEvent.getLocationName());
            event.setVesselName(stdEvent.getVesselName());
            event.setVoyageNumber(stdEvent.getVoyageNumber());
            event.setCarrierRawData(stdEvent.getAdditionalData());

            eventRepository.save(event);
            addedCount++;

            log.debug("➕ New event saved: {} at {} - {}",
                finalEventType,
                stdEvent.getEventTimestamp(),
                stdEvent.getLocationName());
        }

        if (addedCount > 0) {
            log.info("✅ Added {} new events for tracking: {}",
                addedCount, tracking.getTrackingNumber());
        }

        return addedCount;
    }

    /**
     * ✅ Process events on creation (simpler, no deduplication)
     */
    public int processEventsOnCreation(
        TrackingContainer tracking,
        List<StandardizedTrackingData.StandardizedEvent> newEvents
    ) {
        int addedCount = 0;

        for (StandardizedTrackingData.StandardizedEvent stdEvent : newEvents) {
            TrackingEvent event = new TrackingEvent();
            event.setTracking(tracking);
            event.setEventType(stdEvent.getEventType() != null ?
                stdEvent.getEventType() : EventType.UNKNOWN);
            event.setEventTimestamp(stdEvent.getEventTimestamp());
            event.setDescription(stdEvent.getDescription());
            event.setLocationName(stdEvent.getLocationName());
            event.setVesselName(stdEvent.getVesselName());
            event.setVoyageNumber(stdEvent.getVoyageNumber());
            event.setCarrierRawData(stdEvent.getAdditionalData());

            eventRepository.save(event);
            addedCount++;

            log.debug("➕ New event saved: {} at {} - {}",
                stdEvent.getEventType(),
                stdEvent.getEventTimestamp(),
                stdEvent.getLocationName());
        }

        return addedCount;
    }

    /**
     * ✅ Create event key for deduplication
     */
    private String createEventKey(
        LocalDateTime timestamp,
        EventType type,
        String location,
        String description
    ) {
        String timestampStr = timestamp != null ? timestamp.toString() : "null";
        String typeStr = type != null ? type.name() : "null";
        String locationStr = location != null ? location.trim().toUpperCase() : "null";
        String descStr = description != null ?
            description.substring(0, Math.min(100, description.length())).trim() : "null";

        return String.format("%s|%s|%s|%s", timestampStr, typeStr, locationStr, descStr);
    }

    /**
     * ✅ Check if location matches destination port
     */
    private boolean isLocationAtDestination(String locationName, Port destinationPort) {
        if (locationName == null || destinationPort == null) {
            return false;
        }

        String normalizedLocation = locationName.trim().toUpperCase();
        String normalizedDestination = destinationPort.getPortName().trim().toUpperCase();

        return normalizedLocation.contains(normalizedDestination) ||
               normalizedDestination.contains(normalizedLocation);
    }
}