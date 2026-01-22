// src/main/java/com/sm/oms/domain/entity/TrackingEvent.java
package com.sm.oms.domain.entity;

import io.hypersistence.utils.hibernate.type.json.JsonBinaryType;
import com.sm.oms.domain.entity.enums.EventType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcType;
import org.hibernate.annotations.Type;
import org.hibernate.dialect.PostgreSQLEnumJdbcType;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "tracking_events", indexes = {
    @Index(name = "idx_tracking_events_tracking", columnList = "tracking_id"),
    @Index(name = "idx_tracking_events_timestamp", columnList = "event_timestamp"),
    @Index(name = "idx_tracking_events_type", columnList = "event_type")
})
@Getter
@Setter
@NoArgsConstructor
public class TrackingEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tracking_id", nullable = false)
    private TrackingContainer tracking;

    @Enumerated(EnumType.STRING)
    @Column(name = "event_type", nullable = false, columnDefinition = "event_type")
    @JdbcType(PostgreSQLEnumJdbcType.class)
    private EventType eventType;

    @Column(name = "event_timestamp", nullable = false)
    private LocalDateTime eventTimestamp;

    @Column(name = "description", columnDefinition = "TEXT", nullable = false)
    private String description;

    @Column(name = "location_name", length = 200)
    private String locationName;

    @Column(name = "vessel_name", length = 200)
    private String vesselName;

    @Column(name = "voyage_number", length = 50)
    private String voyageNumber;

    @Type(JsonBinaryType.class)
    @Column(name = "carrier_raw_data", columnDefinition = "jsonb")
    private Map<String, Object> carrierRawData;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
