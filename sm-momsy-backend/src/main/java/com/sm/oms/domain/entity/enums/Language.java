// src/main/java/com/sm/oms/domain/entity/enums/Language.java
package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "interface Language")
public enum Language {
    @Schema(description = "Italian")
    IT,
    
    @Schema(description = "English")
    EN
}