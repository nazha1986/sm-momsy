// src/main/java/com/sm/oms/dto/response/CarrierResponse.java
package com.sm.oms.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
@Schema(description = "Carrier information")
public class CarrierResponse {

    @Schema(description = "Carrier ID", example = "123e4567-e89b-12d3-a456-426614174000")
    private UUID id;

    @Schema(description = "Carrier code", example = "MAEU")
    private String code;

    @Schema(description = "Carrier name", example = "Maersk")
    private String name;

    @Schema(description = "API enabled", example = "true")
    private Boolean apiEnabled;

    @Schema(description = "API base URL", example = "https://api.maersk.com")
    private String apiBaseUrl;

    @Schema(description = "Logo URL", example = "/assets/images/carriers/maersk.png")
    private String logoUrl;

    @Schema(description = "API configuration")
    private Map<String, Object> apiConfig;

    @Schema(description = "Polling configuration")
    private Map<String, Object> pollingConfig;

    @Schema(description = "Is active", example = "true")
    private Boolean isActive;
}
