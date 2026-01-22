// src/main/java/com/sm/oms/domain/repository/TrackingContainerRepository.java
package com.sm.oms.domain.repository;

import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.domain.entity.enums.LifecycleState;
import com.sm.oms.domain.entity.enums.SystemState;
import com.sm.oms.domain.repository.custom.TrackingRepositoryCustom;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TrackingContainerRepository extends JpaRepository<TrackingContainer, UUID>, 
                                                      TrackingRepositoryCustom {

    Optional<TrackingContainer> findByTrackingNumber(String trackingNumber);

    boolean existsByTrackingNumber(String trackingNumber);

    @Query("SELECT COUNT(t) FROM TrackingContainer t " +
           "WHERE t.systemState = 'TRACKING_ACTIVE' AND t.deletedAt IS NULL")
    long countActiveTrackings();

    @Query("SELECT COUNT(t) FROM TrackingContainer t " +
           "WHERE t.currentEta BETWEEN :now AND :threshold AND t.deletedAt IS NULL")
    long countArrivingSoon(@Param("now") LocalDateTime now, 
                           @Param("threshold") LocalDateTime threshold);

    @Query("SELECT DISTINCT t FROM TrackingContainer t " +
    	       "LEFT JOIN FETCH t.carrier c " +
    	       "LEFT JOIN FETCH t.originPortEntity " +  // ✅ AGGIUNTO
    	       "LEFT JOIN FETCH t.destinationPortEntity " +  // ✅ AGGIUNTO
    	       "WHERE t.systemState = 'TRACKING_ACTIVE' " +
    	       "AND t.nextPollAt <= :now " +
    	       "AND t.deletedAt IS NULL " +
    	       "ORDER BY t.nextPollAt ASC")
    	List<TrackingContainer> findDueForPolling(@Param("now") LocalDateTime now);

    @Query("SELECT t FROM TrackingContainer t " +
           "WHERE t.expiresAt <= :now " +
           "AND t.systemState = 'TRACKING_ACTIVE' " +
           "AND t.deletedAt IS NULL")
    List<TrackingContainer> findExpired(@Param("now") LocalDateTime now);

    @Query("SELECT t FROM TrackingContainer t " +
           "WHERE t.lifecycleState = :state AND t.deletedAt IS NULL")
    Page<TrackingContainer> findByLifecycleState(@Param("state") LifecycleState state, 
                                                   Pageable pageable);

    @Query("SELECT t FROM TrackingContainer t " +
           "WHERE t.systemState = :state AND t.deletedAt IS NULL")
    Page<TrackingContainer> findBySystemState(@Param("state") SystemState state, 
                                                Pageable pageable);

    @Query("SELECT t FROM TrackingContainer t " +
           "WHERE t.carrier.id = :carrierId AND t.deletedAt IS NULL")
    Page<TrackingContainer> findByCarrierId(@Param("carrierId") UUID carrierId, 
                                             Pageable pageable);

    @Query("SELECT t FROM TrackingContainer t " +
           "WHERE t.createdBy.id = :userId AND t.deletedAt IS NULL")
    Page<TrackingContainer> findByCreatedBy(@Param("userId") UUID userId, 
                                             Pageable pageable);

    @Query("SELECT DISTINCT t FROM TrackingContainer t " +
           "JOIN t.trackingLocations tl " +
           "WHERE tl.location.id = :locationId AND t.deletedAt IS NULL")
    Page<TrackingContainer> findByLocationId(@Param("locationId") UUID locationId, 
                                              Pageable pageable);

    @Query("SELECT DISTINCT t FROM TrackingContainer t " +
           "JOIN t.trackingLocations tl " +
           "WHERE tl.location.id IN :locationIds AND t.deletedAt IS NULL")
    Page<TrackingContainer> findByLocationIds(@Param("locationIds") List<UUID> locationIds, 
                                               Pageable pageable);

    /**
     * ✅ This one is already correct with FETCH
     */
    @Query("SELECT t FROM TrackingContainer t " +
           "LEFT JOIN FETCH t.carrier " +
           "WHERE t.id = :trackingId")
    Optional<TrackingContainer> findByIdWithCarrier(@Param("trackingId") UUID trackingId);

    @Query("SELECT COUNT(DISTINCT t) FROM TrackingContainer t " +
           "JOIN t.alerts a " +
           "WHERE a.resolved = false AND t.deletedAt IS NULL")
    long countWithUnresolvedAlerts();
    
    @Query("SELECT CASE WHEN COUNT(t) > 0 THEN true ELSE false END " +
    	       "FROM TrackingContainer t " +
    	       "WHERE t.trackingNumber = :trackingNumber AND t.deletedAt IS NULL")
    	boolean existsByTrackingNumberAndNotDeleted(@Param("trackingNumber") String trackingNumber);
    
    
    /**
     * ✅ NEW: Find trackings arriving soon within time threshold
     */
    @Query("SELECT DISTINCT t FROM TrackingContainer t " +
           "JOIN t.trackingLocations tl " +
           "WHERE t.currentEta BETWEEN :now AND :threshold " +
           "AND t.systemState = 'TRACKING_ACTIVE' " +
           "AND t.deletedAt IS NULL " +
           "AND tl.location.id IN :locationIds " +
           "ORDER BY t.currentEta ASC")
    List<TrackingContainer> findArrivingSoon(
        @Param("now") LocalDateTime now,
        @Param("threshold") LocalDateTime threshold,
        @Param("locationIds") List<UUID> locationIds,
        Pageable pageable
    );

    /**
     * ✅ NEW: Count trackings by carrier
     */
    @Query("SELECT t.carrier.code, COUNT(t) FROM TrackingContainer t " +
           "WHERE t.systemState = 'TRACKING_ACTIVE' " +
           "AND t.deletedAt IS NULL " +
           "GROUP BY t.carrier.code")
    List<Object[]> countByCarrier();

    /**
     * ✅ NEW: Count trackings by system state
     */
    @Query("SELECT t.systemState, COUNT(t) FROM TrackingContainer t " +
           "WHERE t.deletedAt IS NULL " +
           "GROUP BY t.systemState")
    List<Object[]> countBySystemState();
}