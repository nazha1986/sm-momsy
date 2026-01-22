// src/main/java/com/sm/oms/dto/response/TrackingAlertResponse.java
package com.sm.oms.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import com.sm.oms.domain.entity.enums.AlertSeverity;
import com.sm.oms.domain.entity.enums.AlertType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
@Schema(description = "Tracking alert information")
public class TrackingAlertResponse {

    @Schema(description = "Alert ID", example = "123e4567-e89b-12d3-a456-426614174000")
    private UUID id;

    @Schema(description = "Tracking ID", example = "123e4567-e89b-12d3-a456-426614174001")
    private UUID trackingId;

    @Schema(description = "Alert type", example = "DELAY")
    private AlertType alertType;

    @Schema(description = "Severity", example = "WARNING")
    private AlertSeverity severity;

    @Schema(description = "Title", example = "Shipment Delayed")
    private String title;

    @Schema(description = "Message", example = "ETA postponed by 3 days")
    private String message;

    @Schema(description = "Impact", example = "Arrival delayed")
    private String impact;

    @Schema(description = "Resolved", example = "false")
    private Boolean resolved;

    @Schema(description = "Resolved at timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime resolvedAt;

    @Schema(description = "Resolved by user ID")
    private UUID resolvedBy;

    @Schema(description = "Days until arrival", example = "5")
    private Integer daysUntilArrival;

    @Schema(description = "Created at timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;

    @Schema(description = "Is read by current user", example = "false")
    private Boolean isRead;
}
