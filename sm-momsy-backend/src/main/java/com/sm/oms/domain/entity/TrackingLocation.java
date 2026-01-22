// src/main/java/com/sm/oms/domain/entity/TrackingLocation.java
package com.sm.oms.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "tracking_locations",
    uniqueConstraints = @UniqueConstraint(name = "uk_tracking_location", columnNames = {"tracking_id", "location_id"}),
    indexes = {
        @Index(name = "idx_tracking_locations_tracking", columnList = "tracking_id"),
        @Index(name = "idx_tracking_locations_location", columnList = "location_id"),
        @Index(name = "idx_tracking_locations_primary", columnList = "is_primary")
    }
)
@Getter
@Setter
@NoArgsConstructor
public class TrackingLocation {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tracking_id", nullable = false)
    private TrackingContainer tracking;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "location_id", nullable = false)
    private Location location;

    @Column(name = "is_primary", nullable = false)
    private Boolean isPrimary = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
