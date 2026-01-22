// src/main/java/com/sm/oms/dto/request/UserFilterRequest.java
package com.sm.oms.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import com.sm.oms.domain.entity.enums.Location;
import com.sm.oms.domain.entity.enums.UserRole;
import com.sm.oms.domain.entity.enums.UserStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Filters for user search")
public class UserFilterRequest {

    @Schema(description = "Search term for name or email", example = "ahmad")
    private String search;

    @Schema(description = "Filter by role", example = "ADMIN")
    private UserRole role;

    @Schema(description = "Filter by status", example = "ACTIVE")
    private UserStatus status;

    @Schema(description = "Filter by location", example = "ITALY")
    private Location location;
}