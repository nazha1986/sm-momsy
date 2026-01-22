package com.sm.oms.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.sm.oms.domain.entity.enums.AuditActionType;
import com.sm.oms.dto.request.AuditLogFilterRequest;
import com.sm.oms.dto.response.AuditLogResponse;
import com.sm.oms.dto.response.AuditStatsResponse;

public interface AuditLogService {

    /**
     * Get comprehensive audit statistics for dashboard widgets
     * @return Audit statistics response
     */
    AuditStatsResponse getAuditStats();
    
    /**
     * Retrieve a filtered and paginated list of audit logs
     * @param filters Filter criteria
     * @param pageable Pagination and sorting information
     * @return Page of AuditLog entities
     */
    Page<AuditLogResponse> getAllAuditLogs(AuditLogFilterRequest filters, Pageable pageable);


    /**
     * Retrieve a paginated list of audit logs for a specific user.
     * @param userId The ID of the user.
     * @param pageable Pagination and sorting information.
     * @return Page of AuditLog entities.
     */
    Page<AuditLogResponse> getAuditLogsByUser(UUID userId, Pageable pageable);

    /**
     * Retrieve the complete audit trail for a specific entity.
     * @param entityType The type of the entity (e.g., "User").
     * @param entityId The ID of the entity.
     * @return List of AuditLog entities, typically sorted chronologically.
     */
    List<AuditLogResponse> getEntityTimeline(String entityType, UUID entityId);

    /**
     * Retrieve audit logs for a user within a specific time period.
     * @param userId The ID of the user.
     * @param startDate The start of the period.
     * @param endDate The end of the period.
     * @return List of AuditLog entities.
     */
    List<AuditLogResponse> getUserActivityInPeriod(UUID userId, LocalDateTime startDate, LocalDateTime endDate);

    /**
     * Retrieve recent audit logs of a specific action type since a given time.
     * @param action The type of action (e.g., LOGIN, CREATE).
     * @param since The start time for the search.
     * @return List of AuditLog entities.
     */
    List<AuditLogResponse> getRecentActionsByType(AuditActionType action, LocalDateTime since);
}