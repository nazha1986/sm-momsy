// DetectedAlert.java
package com.sm.oms.service.model;

import com.sm.oms.domain.entity.enums.AlertSeverity;
import com.sm.oms.domain.entity.enums.AlertType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Represents a detected alert (not yet persisted to database)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DetectedAlert {
    private AlertType alertType;
    private AlertSeverity severity;
    private String title;
    private String message;
    private String impact;
    private Integer daysUntilArrival;
}