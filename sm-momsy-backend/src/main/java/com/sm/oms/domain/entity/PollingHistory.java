// src/main/java/com/sm/oms/domain/entity/PollingHistory.java
package com.sm.oms.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "polling_history", indexes = {
    @Index(name = "idx_polling_history_tracking", columnList = "tracking_id"),
    @Index(name = "idx_polling_history_timestamp", columnList = "poll_timestamp"),
    @Index(name = "idx_polling_history_success", columnList = "success")
})
@Getter
@Setter
@NoArgsConstructor
public class PollingHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tracking_id", nullable = false)
    private TrackingContainer tracking;

    @Column(name = "poll_timestamp", nullable = false)
    private LocalDateTime pollTimestamp;

    @Column(name = "success", nullable = false)
    private Boolean success;

    @Column(name = "response_time_ms")
    private Integer responseTimeMs;

    @Column(name = "changes_detected", nullable = false)
    private Boolean changesDetected = false;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (pollTimestamp == null) {
            pollTimestamp = LocalDateTime.now();
        }
        createdAt = LocalDateTime.now();
    }
}
