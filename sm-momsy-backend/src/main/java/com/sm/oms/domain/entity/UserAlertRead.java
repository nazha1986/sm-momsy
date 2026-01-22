// src/main/java/com/sm/oms/domain/entity/UserAlertRead.java
package com.sm.oms.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "user_alert_reads",
    uniqueConstraints = @UniqueConstraint(name = "uk_user_alert_read", columnNames = {"user_id", "alert_id"}),
    indexes = {
        @Index(name = "idx_user_alert_reads_user", columnList = "user_id"),
        @Index(name = "idx_user_alert_reads_alert", columnList = "alert_id")
    }
)
@Getter
@Setter
@NoArgsConstructor
public class UserAlertRead {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "alert_id", nullable = false)
    private TrackingAlert alert;

    @Column(name = "read_at", nullable = false)
    private LocalDateTime readAt;

    @PrePersist
    protected void onCreate() {
        readAt = LocalDateTime.now();
    }
}