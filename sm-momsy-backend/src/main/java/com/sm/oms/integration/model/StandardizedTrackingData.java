// StandardizedTrackingData.java
package com.sm.oms.integration.model;

import com.sm.oms.domain.entity.enums.EventType;
import com.sm.oms.domain.entity.enums.LifecycleState;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
@Builder
public class StandardizedTrackingData {
    
    // Identificatori
    private String trackingNumber;
    private String carrierBookingReference;
    private String transportDocumentReference;
    
    // Location & Status
    private String currentLocation;
    private String currentLocationCode;  // UN/LOCODE
    private LifecycleState suggestedLifecycleState;
    
    // ETA
    private LocalDateTime estimatedArrival;
    private LocalDateTime actualArrival;
    
    // Vessel Info
    private String vesselName;
    private String vesselIMO;
    private String voyageNumber;
    
    // Events
    private List<StandardizedEvent> events;
    
    // Raw Data (per debug)
    private Map<String, Object> rawData;
    
    // Metadata
    private LocalDateTime fetchedAt;
    private String carrierCode;
    private Boolean dataAvailable;
    private String errorMessage;
    
    @Data
    @Builder
    public static class StandardizedEvent {
        private EventType eventType;
        private LocalDateTime eventTimestamp;
        private String description;
        private String locationName;
        private String locationCode;
        private String vesselName;
        private String voyageNumber;
        private Map<String, Object> additionalData;
    }
}