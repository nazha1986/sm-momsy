// TrackingContainer.java - UPDATED
package com.sm.oms.domain.entity;

import io.hypersistence.utils.hibernate.type.json.JsonBinaryType;
import com.sm.oms.domain.entity.enums.ExceptionState;
import com.sm.oms.domain.entity.enums.LifecycleState;
import com.sm.oms.domain.entity.enums.SystemState;
import com.sm.oms.domain.entity.enums.TrackingNumberType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcType;
import org.hibernate.annotations.SQLRestriction;
import org.hibernate.annotations.Type;
import org.hibernate.dialect.PostgreSQLEnumJdbcType;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "tracking_containers", indexes = {
        @Index(name = "idx_tracking_tracking_number", columnList = "tracking_number"),
        @Index(name = "idx_tracking_carrier", columnList = "carrier_id"),
        @Index(name = "idx_tracking_lifecycle_state", columnList = "lifecycle_state"),
        @Index(name = "idx_tracking_system_state", columnList = "system_state"),
        @Index(name = "idx_tracking_expires_at", columnList = "expires_at"),
        @Index(name = "idx_tracking_next_poll_at", columnList = "next_poll_at"),
        @Index(name = "idx_tracking_created_by", columnList = "created_by"),
        @Index(name = "idx_tracking_active_polling", columnList = "next_poll_at, carrier_id"),
        @Index(name = "idx_tracking_origin_port", columnList = "origin_port_number"),
        @Index(name = "idx_tracking_destination_port", columnList = "destination_port_number"),
        @Index(name = "idx_tracking_current_location", columnList = "current_location_id")
})
@SQLRestriction("deleted_at IS NULL")
@Getter
@Setter
@NoArgsConstructor
public class TrackingContainer {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "tracking_number", nullable = false, unique = true, length = 50)
    private String trackingNumber;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "tracking_number_type", columnDefinition = "tracking_number_type")
    @JdbcType(PostgreSQLEnumJdbcType.class)
    private TrackingNumberType trackingNumberType = TrackingNumberType.UNKNOWN;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "carrier_id", nullable = false)
    private Carrier carrier;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "origin_port_number", referencedColumnName = "port_number")
    private Port originPortEntity;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "destination_port_number", referencedColumnName = "port_number")
    private Port destinationPortEntity;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "current_location_id", referencedColumnName = "id")
    private GeoLocation currentLocationEntity;
    
    @Column(name = "progress_percentage")
    private Integer progressPercentage = 0;
    
    @Type(JsonBinaryType.class)
    @Column(name = "progress", columnDefinition = "jsonb")
    private Map<String, Object> progress;

    @Column(name = "progress_80_reached")
    private Boolean progress80Reached = false;

    @Column(name = "completion_notification_sent")
    private Boolean completionNotificationSent = false;
    
    // States
    @Enumerated(EnumType.STRING)
    @Column(name = "lifecycle_state", nullable = false, columnDefinition = "lifecycle_state")
    @JdbcType(PostgreSQLEnumJdbcType.class)
    private LifecycleState lifecycleState = LifecycleState.CREATED;

    @Enumerated(EnumType.STRING)
    @Column(name = "exception_state", columnDefinition = "exception_state")
    @JdbcType(PostgreSQLEnumJdbcType.class)
    private ExceptionState exceptionState;

    @Enumerated(EnumType.STRING)
    @Column(name = "system_state", nullable = false, columnDefinition = "system_state")
    @JdbcType(PostgreSQLEnumJdbcType.class)
    private SystemState systemState = SystemState.TRACKING_ACTIVE;

    @Column(name = "pause_reason", columnDefinition = "TEXT")
    private String pauseReason;

    // Location & ETA
    @Column(name = "current_location", length = 200)
    private String currentLocation;

    @Column(name = "current_eta")
    private LocalDateTime currentEta;

    @Column(name = "original_eta")
    private LocalDateTime originalEta;

    @Column(name = "delay_days")
    private Integer delayDays = 0;

    // Configuration
    @Type(JsonBinaryType.class)
    @Column(name = "config", columnDefinition = "jsonb", nullable = false)
    private Map<String, Object> config;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    // Polling
    @Column(name = "last_poll_at")
    private LocalDateTime lastPollAt;

    @Column(name = "next_poll_at")
    private LocalDateTime nextPollAt;

    @Column(name = "failed_poll_attempts", nullable = false)
    private Integer failedPollAttempts = 0;

    @Column(name = "last_poll_error", columnDefinition = "TEXT")
    private String lastPollError;

    // Integration
    @Column(name = "carrier_integration_pending", nullable = false)
    private Boolean carrierIntegrationPending = true;

    @Type(JsonBinaryType.class)
    @Column(name = "last_raw_response", columnDefinition = "jsonb")
    private Map<String, Object> lastRawResponse;

    // Completion
    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "completion_notes", columnDefinition = "TEXT")
    private String completionNotes;

    @Column(name = "container_load_datetime")
    private LocalDateTime containerLoadDatetime;

    // Audit
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    // Relationships
    @OneToMany(mappedBy = "tracking", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<TrackingLocation> trackingLocations = new HashSet<>();

    @OneToMany(mappedBy = "tracking", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<TrackingEvent> events = new HashSet<>();

    @OneToMany(mappedBy = "tracking", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<TrackingAlert> alerts = new HashSet<>();

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public void softDelete() {
        this.deletedAt = LocalDateTime.now();
    }

    public boolean isDeleted() {
        return deletedAt != null;
    }

    public boolean isActive() {
        return systemState == SystemState.TRACKING_ACTIVE && !isDeleted();
    }

    public boolean isPaused() {
        return systemState == SystemState.TRACKING_PAUSED;
    }

    public boolean isCompleted() {
        return completedAt != null || lifecycleState == LifecycleState.DELIVERED;
    }

    public boolean isExpired() {
        return expiresAt != null && LocalDateTime.now().isAfter(expiresAt);
    }

    // Helper methods for locations
    public void addLocation(Location location, boolean isPrimary) {
        TrackingLocation trackingLocation = new TrackingLocation();
        trackingLocation.setTracking(this);
        trackingLocation.setLocation(location);
        trackingLocation.setIsPrimary(isPrimary);
        trackingLocations.add(trackingLocation);
    }

    public void removeLocation(Location location) {
        trackingLocations.removeIf(tl -> tl.getLocation().equals(location));
    }

    public Set<Location> getLocations() {
        Set<Location> locations = new HashSet<>();
        for (TrackingLocation tl : trackingLocations) {
            locations.add(tl.getLocation());
        }
        return locations;
    }
}