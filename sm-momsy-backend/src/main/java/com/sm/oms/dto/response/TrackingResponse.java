// src/main/java/com/sm/oms/dto/response/TrackingResponse.java
package com.sm.oms.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import com.sm.oms.domain.entity.enums.ArrivalUrgency;
import com.sm.oms.domain.entity.enums.ExceptionState;
import com.sm.oms.domain.entity.enums.LifecycleState;
import com.sm.oms.domain.entity.enums.SystemState;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
@Schema(description = "Tracking container information")
public class TrackingResponse {

    @Schema(description = "Tracking ID", example = "123e4567-e89b-12d3-a456-426614174000")
    private UUID id;

    @Schema(description = "Tracking number", example = "MAEU1234567")
    private String trackingNumber;

    @Schema(description = "Carrier information")
    private CarrierResponse carrier;

    @Schema(description = "Description", example = "Client ABC - Olive Oil")
    private String description;

    @Schema(description = "Origin port information")
    private PortResponse originPort;

    @Schema(description = "Destination port information")
    private PortResponse destinationPort;

    @Schema(description = "Lifecycle state", example = "IN_TRANSIT")
    private LifecycleState lifecycleState;

    @Schema(description = "Exception state", example = "DELAYED")
    private ExceptionState exceptionState;

    @Schema(description = "System state", example = "TRACKING_ACTIVE")
    private SystemState systemState;

    @Schema(description = "Pause reason", example = "Customs inspection")
    private String pauseReason;

    // ✅ FIXED: Separate fields for entity and description
    @Schema(description = "Current geographic location (structured)")
    private GeoLocationResponse currentLocationEntity;

    @Schema(description = "Current location description from carrier", example = "Mediterranean Sea")
    private String currentLocationDescription;

    @Schema(description = "Current ETA")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime currentEta;

    @Schema(description = "Original ETA")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime originalEta;

    @Schema(description = "Delay days", example = "3")
    private Integer delayDays;

    @Schema(description = "Configuration")
    private Map<String, Object> config;

    @Schema(description = "Expires at timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime expiresAt;

    @Schema(description = "Last poll at timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime lastPollAt;

    @Schema(description = "Carrier integration pending", example = "false")
    private Boolean carrierIntegrationPending;

    @Schema(description = "Completed at timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime completedAt;

    @Schema(description = "Completion notes", example = "Delivered successfully")
    private String completionNotes;

    @Schema(description = "Assigned locations")
    private List<LocationResponse> locations;

    @Schema(description = "Created by user ID")
    private UUID createdBy;

    @Schema(description = "Created at timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;

    @Schema(description = "Updated at timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime updatedAt;

    @Schema(description = "Container load date and time")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime containerLoadDatetime;

    @Schema(description = "Unresolved alerts count", example = "2")
    private Long unresolvedAlertsCount;

    @Schema(description = "Unified tracking progress")
    private TrackingProgressResponse progress;

    @Schema(description = "Arrival urgency category", example = "SOON")
    private ArrivalUrgency arrivalUrgency;
}