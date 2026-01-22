// src/main/java/com/sm/oms/domain/repository/TrackingAlertRepository.java
package com.sm.oms.domain.repository;

import com.sm.oms.domain.entity.TrackingAlert;
import com.sm.oms.domain.entity.enums.AlertSeverity;
import com.sm.oms.domain.entity.enums.AlertType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface TrackingAlertRepository extends JpaRepository<TrackingAlert, UUID> {
    
    @Query("SELECT a FROM TrackingAlert a WHERE a.tracking.id = :trackingId ORDER BY a.createdAt DESC")
    List<TrackingAlert> findByTrackingIdOrderByCreatedAtDesc(@Param("trackingId") UUID trackingId);
    
    @Query("SELECT a FROM TrackingAlert a WHERE a.resolved = false ORDER BY a.createdAt DESC")
    List<TrackingAlert> findUnresolvedOrderByCreatedAtDesc();
    
    @Query("SELECT a FROM TrackingAlert a WHERE a.resolved = false ORDER BY a.severity DESC, a.createdAt DESC")
    Page<TrackingAlert> findUnresolvedOrderBySeverity(Pageable pageable);
    
    @Query("SELECT a FROM TrackingAlert a WHERE a.tracking.id = :trackingId AND a.resolved = false")
    List<TrackingAlert> findUnresolvedByTrackingId(@Param("trackingId") UUID trackingId);
    
    @Query("SELECT COUNT(a) FROM TrackingAlert a WHERE a.resolved = false")
    long countUnresolved();
    
    @Query("SELECT COUNT(a) FROM TrackingAlert a WHERE a.tracking.id = :trackingId AND a.resolved = false")
    long countUnresolvedByTrackingId(@Param("trackingId") UUID trackingId);
    
    @Query("SELECT a FROM TrackingAlert a WHERE a.severity = :severity AND a.resolved = false ORDER BY a.createdAt DESC")
    List<TrackingAlert> findUnresolvedBySeverity(@Param("severity") AlertSeverity severity);
    
    @Query("SELECT a FROM TrackingAlert a WHERE a.alertType = :type AND a.createdAt > :since")
    List<TrackingAlert> findRecentByType(@Param("type") AlertType type, @Param("since") LocalDateTime since);
    
    @Query("SELECT DISTINCT a FROM TrackingAlert a " +
           "JOIN a.tracking t " +
           "JOIN t.trackingLocations tl " +
           "WHERE tl.location.id IN :locationIds AND a.resolved = false " +
           "ORDER BY a.severity DESC, a.createdAt DESC")
    List<TrackingAlert> findUnresolvedByLocationIds(@Param("locationIds") List<UUID> locationIds);
}
