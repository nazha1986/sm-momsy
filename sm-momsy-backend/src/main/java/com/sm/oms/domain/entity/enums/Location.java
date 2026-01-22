// src/main/java/com/sm/oms/domain/entity/enums/Location.java
package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Operating location")
public enum Location {
    @Schema(description = "Italy")
    ITALY,
    
    @Schema(description = "United Arab Emirates")
    UAE,
    
    @Schema(description = "Belgium")
    BELGIUM
}