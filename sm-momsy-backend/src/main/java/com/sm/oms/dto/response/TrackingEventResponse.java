// src/main/java/com/sm/oms/dto/response/TrackingEventResponse.java
package com.sm.oms.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import com.sm.oms.domain.entity.enums.EventType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
@Schema(description = "Tracking event information")
public class TrackingEventResponse {

    @Schema(description = "Event ID", example = "123e4567-e89b-12d3-a456-426614174000")
    private UUID id;

    @Schema(description = "Event type", example = "IN_TRANSIT")
    private EventType eventType;

    @Schema(description = "Event timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime eventTimestamp;

    @Schema(description = "Description", example = "Container loaded on vessel")
    private String description;

    @Schema(description = "Location name", example = "Shanghai Port")
    private String locationName;

    @Schema(description = "Vessel name", example = "MAERSK EDINBURGH")
    private String vesselName;

    @Schema(description = "Voyage number", example = "V001")
    private String voyageNumber;

    @Schema(description = "Carrier raw data")
    private Map<String, Object> carrierRawData;

    @Schema(description = "Created at timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;
}
