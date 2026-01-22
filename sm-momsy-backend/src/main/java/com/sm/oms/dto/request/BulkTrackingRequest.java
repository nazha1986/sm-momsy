// src/main/java/com/sm/oms/dto/request/BulkTrackingRequest.java
package com.sm.oms.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request for bulk operations on trackings")
public class BulkTrackingRequest {

    @Schema(description = "List of tracking IDs", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotEmpty(message = "Tracking IDs list cannot be empty")
    private List<UUID> trackingIds;

    @Schema(description = "Update request to apply to all trackings")
    private UpdateTrackingRequest updates;
}
