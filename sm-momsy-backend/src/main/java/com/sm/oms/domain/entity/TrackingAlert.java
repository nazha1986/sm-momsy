// src/main/java/com/sm/oms/domain/entity/TrackingAlert.java
package com.sm.oms.domain.entity;

import com.sm.oms.domain.entity.enums.AlertSeverity;
import com.sm.oms.domain.entity.enums.AlertType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcType;
import org.hibernate.dialect.PostgreSQLEnumJdbcType;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "tracking_alerts", indexes = {
    @Index(name = "idx_tracking_alerts_tracking", columnList = "tracking_id"),
    @Index(name = "idx_tracking_alerts_resolved", columnList = "resolved"),
    @Index(name = "idx_tracking_alerts_severity", columnList = "severity"),
    @Index(name = "idx_tracking_alerts_created_at", columnList = "created_at")
})
@Getter
@Setter
@NoArgsConstructor
public class TrackingAlert {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tracking_id", nullable = false)
    private TrackingContainer tracking;

    @Enumerated(EnumType.STRING)
    @Column(name = "alert_type", nullable = false, columnDefinition = "alert_type")
    @JdbcType(PostgreSQLEnumJdbcType.class)
    private AlertType alertType;

    @Enumerated(EnumType.STRING)
    @Column(name = "severity", nullable = false, columnDefinition = "alert_severity")
    @JdbcType(PostgreSQLEnumJdbcType.class)
    private AlertSeverity severity;

    @Column(name = "title", nullable = false, length = 200)
    private String title;

    @Column(name = "message", columnDefinition = "TEXT", nullable = false)
    private String message;

    @Column(name = "impact", columnDefinition = "TEXT")
    private String impact;

    @Column(name = "resolved", nullable = false)
    private Boolean resolved = false;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resolved_by")
    private User resolvedBy;

    @Column(name = "days_until_arrival")
    private Integer daysUntilArrival;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public void resolve(User user) {
        this.resolved = true;
        this.resolvedAt = LocalDateTime.now();
        this.resolvedBy = user;
    }
}
