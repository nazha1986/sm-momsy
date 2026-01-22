// src/main/java/com/sm/oms/dto/request/PortRequest.java
package com.sm.oms.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Port information for tracking")
public class PortRequest {

    @Schema(description = "Port number (primary key)", 
            example = "CNSHA")
    @Size(max = 20, message = "Port number must not exceed 20 characters")
    private String portNumber;

    @Schema(description = "Port name", requiredMode = Schema.RequiredMode.REQUIRED, example = "Shanghai Port")
    @NotBlank(message = "Port Name is required")
    private String portName;

    @Schema(description = "Country code", example = "CN")
    private String countryCode;

    @Schema(description = "Country name", example = "China")
    private String countryName;

    @Schema(description = "Latitude", example = "31.230416")
    private BigDecimal latitude;

    @Schema(description = "Longitude", example = "121.473701")
    private BigDecimal longitude;
}