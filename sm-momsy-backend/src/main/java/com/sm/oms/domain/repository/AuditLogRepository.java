package com.sm.oms.domain.repository;

import com.sm.oms.domain.entity.AuditLog;
import com.sm.oms.domain.entity.enums.AuditActionType;
import com.sm.oms.domain.entity.enums.AuditCriticality;
import com.sm.oms.domain.entity.enums.AuditResourceType;
import com.sm.oms.domain.repository.custom.AuditLogRepositoryCustom;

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
public interface AuditLogRepository extends JpaRepository<AuditLog, UUID>, AuditLogRepositoryCustom  {

    // ============================================
    // EXISTING QUERIES
    // ============================================
    
    Page<AuditLog> findByUserId(UUID userId, Pageable pageable);
    
    Page<AuditLog> findByEntityTypeAndEntityId(String entityType, UUID entityId, Pageable pageable);
    
    @Query("SELECT a FROM AuditLog a WHERE a.entityType = :entityType AND a.entityId = :entityId ORDER BY a.createdAt DESC")
    List<AuditLog> findEntityTimeline(@Param("entityType") String entityType, @Param("entityId") UUID entityId);
    
    @Query("SELECT a FROM AuditLog a WHERE a.user.id = :userId AND a.createdAt BETWEEN :startDate AND :endDate")
    List<AuditLog> findUserActivityInPeriod(@Param("userId") UUID userId, @Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
    
    @Query("SELECT a FROM AuditLog a WHERE a.action = :action AND a.createdAt > :since")
    List<AuditLog> findRecentActionsByType(@Param("action") AuditActionType action, @Param("since") LocalDateTime since);

    // ============================================
    // NEW STATISTICS QUERIES
    // ============================================

    // --- WIDGET 1: OVERVIEW COUNTS ---
    
    @Query("SELECT COUNT(a) FROM AuditLog a")
    long countAllAuditLogs();
    
    @Query("SELECT COUNT(a) FROM AuditLog a WHERE a.createdAt > :since")
    long countAuditLogsSince(@Param("since") LocalDateTime since);
    
    @Query("SELECT COUNT(a) FROM AuditLog a WHERE a.criticality = :criticality AND a.createdAt > :since")
    long countByCriticalityAndSince(
        @Param("criticality") AuditCriticality criticality, 
        @Param("since") LocalDateTime since
    );
    
    @Query("SELECT COUNT(a) FROM AuditLog a WHERE a.action IN :failedActions AND a.createdAt > :since")
    long countFailedOperationsSince(
        @Param("failedActions") List<AuditActionType> failedActions,
        @Param("since") LocalDateTime since
    );

    // --- WIDGET 2: ACTION BREAKDOWN ---
    
    @Query("SELECT a.action, COUNT(a) FROM AuditLog a WHERE a.createdAt > :since GROUP BY a.action ORDER BY COUNT(a) DESC")
    List<Object[]> countByActionTypeSince(@Param("since") LocalDateTime since);

    // --- WIDGET 3: RESOURCE ACTIVITY ---
    
    @Query("SELECT a.resourceType, COUNT(a) FROM AuditLog a WHERE a.createdAt > :since AND a.resourceType IS NOT NULL GROUP BY a.resourceType ORDER BY COUNT(a) DESC")
    List<Object[]> countByResourceTypeSince(@Param("since") LocalDateTime since);
    
    @Query("SELECT COUNT(a) FROM AuditLog a WHERE a.resourceType = :resourceType AND a.action = :action AND a.createdAt > :since")
    long countByResourceAndActionSince(
        @Param("resourceType") AuditResourceType resourceType,
        @Param("action") AuditActionType action,
        @Param("since") LocalDateTime since
    );

    // --- WIDGET 4: CRITICALITY & SECURITY ---
    
    @Query("SELECT a.criticality, COUNT(a) FROM AuditLog a WHERE a.createdAt > :since GROUP BY a.criticality ORDER BY a.criticality DESC")
    List<Object[]> countByCriticalitySince(@Param("since") LocalDateTime since);
    
    @Query("""
        SELECT u.firstName || ' ' || u.lastName, u.email, COUNT(a), MAX(a.createdAt)
        FROM AuditLog a
        JOIN a.user u
        WHERE a.createdAt > :since
        GROUP BY u.id, u.firstName, u.lastName, u.email
        ORDER BY COUNT(a) DESC
    """)
    List<Object[]> findMostActiveUsersSince(@Param("since") LocalDateTime since, Pageable pageable);
    
    @Query("SELECT a FROM AuditLog a WHERE a.criticality = :criticality AND a.createdAt > :since ORDER BY a.createdAt DESC")
    List<AuditLog> findRecentByCriticality(
        @Param("criticality") AuditCriticality criticality,
        @Param("since") LocalDateTime since,
        Pageable pageable
    );

    // --- ADDITIONAL INSIGHTS ---
    
    @Query("SELECT EXTRACT(HOUR FROM a.createdAt), COUNT(a) FROM AuditLog a WHERE a.createdAt > :since GROUP BY EXTRACT(HOUR FROM a.createdAt) ORDER BY EXTRACT(HOUR FROM a.createdAt)")
    List<Object[]> countByHourOfDaySince(@Param("since") LocalDateTime since);
    
    // --- SECURITY MONITORING ---
    
    @Query("""
        SELECT COUNT(a) FROM AuditLog a 
        WHERE a.action = 'LOGIN_FAILED' 
        AND a.user.id = :userId 
        AND a.createdAt > :since
    """)
    long countFailedLoginAttempts(@Param("userId") UUID userId, @Param("since") LocalDateTime since);
    
    @Query("""
        SELECT a.ipAddress, COUNT(a) 
        FROM AuditLog a 
        WHERE a.action IN :suspiciousActions 
        AND a.createdAt > :since 
        GROUP BY a.ipAddress 
        HAVING COUNT(a) > :threshold
        ORDER BY COUNT(a) DESC
    """)
    List<Object[]> findSuspiciousIpAddresses(
        @Param("suspiciousActions") List<AuditActionType> suspiciousActions,
        @Param("since") LocalDateTime since,
        @Param("threshold") long threshold
    );
}