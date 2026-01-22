// src/main/java/com/sm/oms/domain/repository/PollingHistoryRepository.java
package com.sm.oms.domain.repository;

import com.sm.oms.domain.entity.PollingHistory;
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
public interface PollingHistoryRepository extends JpaRepository<PollingHistory, UUID> {
    
    @Query("SELECT ph FROM PollingHistory ph WHERE ph.tracking.id = :trackingId ORDER BY ph.pollTimestamp DESC")
    List<PollingHistory> findByTrackingIdOrderByTimestampDesc(@Param("trackingId") UUID trackingId);
    
    @Query("SELECT ph FROM PollingHistory ph WHERE ph.tracking.id = :trackingId ORDER BY ph.pollTimestamp DESC")
    Page<PollingHistory> findByTrackingId(@Param("trackingId") UUID trackingId, Pageable pageable);
    
    @Query("SELECT COUNT(ph) FROM PollingHistory ph WHERE ph.success = false AND ph.pollTimestamp > :since")
    long countFailedSince(@Param("since") LocalDateTime since);
    
    @Query("SELECT AVG(ph.responseTimeMs) FROM PollingHistory ph WHERE ph.success = true AND ph.pollTimestamp > :since")
    Double averageResponseTimeSince(@Param("since") LocalDateTime since);
}
