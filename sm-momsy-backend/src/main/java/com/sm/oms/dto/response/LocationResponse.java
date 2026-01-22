package com.sm.oms.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
@Schema(description = "Location information")
public class LocationResponse {

    @Schema(description = "Location ID", example = "123e4567-e89b-12d3-a456-426614174000")
    private UUID id;

    @Schema(description = "Location code", example = "ITALY")
    private String code;

    @Schema(description = "Location name", example = "Italy")
    private String name;

    @Schema(description = "Country", example = "Italy")
    private String country;

    @Schema(description = "Is active", example = "true")
    private Boolean isActive;
}