// src/main/java/com/sm/oms/domain/repository/TrackingEventRepository.java
package com.sm.oms.domain.repository;

import com.sm.oms.domain.entity.TrackingEvent;
import com.sm.oms.domain.entity.enums.EventType;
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
public interface TrackingEventRepository extends JpaRepository<TrackingEvent, UUID> {
    
    @Query("SELECT e FROM TrackingEvent e WHERE e.tracking.id = :trackingId ORDER BY e.eventTimestamp DESC")
    List<TrackingEvent> findByTrackingIdOrderByTimestampDesc(@Param("trackingId") UUID trackingId);
    
    @Query("SELECT e FROM TrackingEvent e WHERE e.tracking.id = :trackingId ORDER BY e.eventTimestamp DESC")
    Page<TrackingEvent> findByTrackingId(@Param("trackingId") UUID trackingId, Pageable pageable);
    
    @Query("SELECT e FROM TrackingEvent e WHERE e.eventType = :eventType AND e.eventTimestamp > :since")
    List<TrackingEvent> findRecentByEventType(@Param("eventType") EventType eventType, @Param("since") LocalDateTime since);
    
    @Query("SELECT COUNT(e) FROM TrackingEvent e WHERE e.tracking.id = :trackingId")
    long countByTrackingId(@Param("trackingId") UUID trackingId);
}
