package com.sm.oms.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Port information response")
public class PortResponse {

    @Schema(description = "Port number", example = "12345")
    private String portNumber;

    @Schema(description = "Port name", example = "Port of Genoa")
    private String portName;

    @Schema(description = "Region number", example = "10")
    private String regionNumber;

    @Schema(description = "Region name", example = "Mediterranean")
    private String regionName;

    @Schema(description = "Country code", example = "IT")
    private String countryCode;

    @Schema(description = "Country name", example = "Italy")
    private String countryName;

    @Schema(description = "Latitude", example = "44.4056")
    private BigDecimal latitude;

    @Schema(description = "Longitude", example = "8.9463")
    private BigDecimal longitude;

}