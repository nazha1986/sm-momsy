// src/main/java/com/sm/oms/dto/response/GeoLocationResponse.java
package com.sm.oms.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
@Schema(description = "Geographic location information")
public class GeoLocationResponse {
    
    @Schema(description = "Location ID", example = "123e4567-e89b-12d3-a456-426614174000")
    private UUID id;
    
    @Schema(description = "Location code", example = "CNSHA")
    private String locationCode;
    
    @Schema(description = "Location name", example = "Shanghai")
    private String locationName;
    
    @Schema(description = "Country code", example = "CN")
    private String countryCode;
    
    @Schema(description = "Country name", example = "China")
    private String countryName;
    
    @Schema(description = "Region name", example = "Shanghai")
    private String regionName;
    
    @Schema(description = "Latitude", example = "31.230416")
    private BigDecimal latitude;
    
    @Schema(description = "Longitude", example = "121.473701")
    private BigDecimal longitude;
    
    @Schema(description = "Data source", example = "NOMINATIM")
    private String source;
    
    @Schema(description = "Created at timestamp")
    private LocalDateTime createdAt;
}