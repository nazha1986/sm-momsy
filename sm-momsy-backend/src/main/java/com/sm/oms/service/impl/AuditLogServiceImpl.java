package com.sm.oms.service.impl;

import com.sm.oms.domain.entity.AuditLog;
import com.sm.oms.domain.entity.enums.AuditActionType;
import com.sm.oms.domain.entity.enums.AuditCriticality;
import com.sm.oms.domain.entity.enums.AuditResourceType;
import com.sm.oms.domain.repository.AuditLogRepository;
import com.sm.oms.dto.mapper.AuditLogMapper;
import com.sm.oms.dto.request.AuditLogFilterRequest;
import com.sm.oms.dto.response.AuditLogResponse;
import com.sm.oms.dto.response.AuditStatsResponse;
import com.sm.oms.service.AuditLogService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuditLogServiceImpl implements AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final AuditLogMapper auditLogMapper; 
    /**
     * ✅ Get comprehensive audit statistics
     * Cached for 5 minutes to reduce database load
     */
    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = "auditStats", unless = "#result == null")
    public AuditStatsResponse getAuditStats() {
        log.info("Generating audit statistics...");
        
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime last24Hours = now.minusHours(24);
        LocalDateTime last7Days = now.minusDays(7);
        LocalDateTime last30Days = now.minusDays(30);

        // ============================================
        // WIDGET 1: OVERVIEW STATISTICS
        // ============================================
        
        long totalAuditLogs = auditLogRepository.countAllAuditLogs();
        long logsLast24Hours = auditLogRepository.countAuditLogsSince(last24Hours);
        long logsLast7Days = auditLogRepository.countAuditLogsSince(last7Days);
        long logsLast30Days = auditLogRepository.countAuditLogsSince(last30Days);
        
        long criticalActionsLast7Days = auditLogRepository.countByCriticalityAndSince(
            AuditCriticality.CRITICAL, 
            last7Days
        );
        
        // Count failed operations (LOGIN_FAILED, etc.)
        List<AuditActionType> failedActions = Arrays.asList(
            AuditActionType.LOGIN_FAILED
        );
        long failedOperationsLast7Days = auditLogRepository.countFailedOperationsSince(
            failedActions, 
            last7Days
        );

        log.debug("Overview stats - Total: {}, Last 24h: {}, Last 7d: {}, Last 30d: {}", 
            totalAuditLogs, logsLast24Hours, logsLast7Days, logsLast30Days);

        // ============================================
        // WIDGET 2: ACTIONS BREAKDOWN
        // ============================================
        
        List<Object[]> actionCounts = auditLogRepository.countByActionTypeSince(last30Days);
        long totalActionsLast30Days = actionCounts.stream()
            .mapToLong(row -> (Long) row[1])
            .sum();
        
        List<AuditStatsResponse.ActionBreakdown> actionBreakdown = actionCounts.stream()
            .map(row -> {
                AuditActionType action = (AuditActionType) row[0];
                Long count = (Long) row[1];
                Double percentage = totalActionsLast30Days > 0 
                    ? BigDecimal.valueOf(count * 100.0 / totalActionsLast30Days)
                        .setScale(1, RoundingMode.HALF_UP)
                        .doubleValue()
                    : 0.0;
                
                return AuditStatsResponse.ActionBreakdown.builder()
                    .action(action)
                    .count(count)
                    .percentage(percentage)
                    .build();
            })
            .limit(10) // Top 10 actions
            .collect(Collectors.toList());

        log.debug("Action breakdown - {} types found", actionBreakdown.size());

        // ============================================
        // WIDGET 3: RESOURCE ACTIVITY
        // ============================================
        
        List<Object[]> resourceCounts = auditLogRepository.countByResourceTypeSince(last30Days);
        
        List<AuditStatsResponse.ResourceActivity> resourceActivity = resourceCounts.stream()
            .map(row -> {
                AuditResourceType resourceType = (AuditResourceType) row[0];
                Long totalCount = (Long) row[1];
                
                // Get breakdown by action type for this resource
                long createCount = auditLogRepository.countByResourceAndActionSince(
                    resourceType, AuditActionType.CREATE, last30Days
                );
                long updateCount = auditLogRepository.countByResourceAndActionSince(
                    resourceType, AuditActionType.UPDATE, last30Days
                );
                long deleteCount = auditLogRepository.countByResourceAndActionSince(
                    resourceType, AuditActionType.DELETE, last30Days
                );
                long otherCount = totalCount - createCount - updateCount - deleteCount;
                
                return AuditStatsResponse.ResourceActivity.builder()
                    .resourceType(resourceType)
                    .totalOperations(totalCount)
                    .createCount(createCount)
                    .updateCount(updateCount)
                    .deleteCount(deleteCount)
                    .otherCount(otherCount)
                    .build();
            })
            .collect(Collectors.toList());

        log.debug("Resource activity - {} resources found", resourceActivity.size());

        // ============================================
        // WIDGET 4: CRITICALITY & SECURITY
        // ============================================
        
        List<Object[]> criticalityCounts = auditLogRepository.countByCriticalitySince(last30Days);
        long totalCriticalityLast30Days = criticalityCounts.stream()
            .mapToLong(row -> (Long) row[1])
            .sum();
        
        List<AuditStatsResponse.CriticalityBreakdown> criticalityBreakdown = criticalityCounts.stream()
            .map(row -> {
                AuditCriticality criticality = (AuditCriticality) row[0];
                Long count = (Long) row[1];
                Double percentage = totalCriticalityLast30Days > 0
                    ? BigDecimal.valueOf(count * 100.0 / totalCriticalityLast30Days)
                        .setScale(1, RoundingMode.HALF_UP)
                        .doubleValue()
                    : 0.0;
                
                return AuditStatsResponse.CriticalityBreakdown.builder()
                    .criticality(criticality)
                    .count(count)
                    .percentage(percentage)
                    .build();
            })
            .collect(Collectors.toList());

        log.debug("Criticality breakdown - {} levels", criticalityBreakdown.size());

        // Most active users (top 5)
        List<Object[]> userActivityData = auditLogRepository.findMostActiveUsersSince(
            last30Days, 
            PageRequest.of(0, 5)
        );
        
        List<AuditStatsResponse.UserActivity> mostActiveUsers = userActivityData.stream()
            .map(row -> AuditStatsResponse.UserActivity.builder()
                .userName((String) row[0])
                .userEmail((String) row[1])
                .actionCount((Long) row[2])
                .lastAction((LocalDateTime) row[3])
                .build())
            .collect(Collectors.toList());

        log.debug("Most active users - {} users", mostActiveUsers.size());

        // ============================================
        // ADDITIONAL INSIGHTS
        // ============================================
        
        // Recent critical actions (last 10)
        List<AuditLog> criticalLogs = auditLogRepository.findRecentByCriticality(
            AuditCriticality.CRITICAL,
            last30Days,
            PageRequest.of(0, 10)
        );
        
        List<AuditStatsResponse.RecentAction> recentCriticalActions = criticalLogs.stream()
            .map(log -> AuditStatsResponse.RecentAction.builder()
                .action(log.getAction())
                .resourceType(log.getResourceType())
                .message(log.getMessage() != null ? log.getMessage() : "No message")
                .userName(log.getUser() != null 
                    ? log.getUser().getFirstName() + " " + log.getUser().getLastName()
                    : "System")
                .timestamp(log.getCreatedAt())
                .criticality(log.getCriticality())
                .build())
            .collect(Collectors.toList());

        log.debug("Recent critical actions - {} found", recentCriticalActions.size());

        // Activity by hour (0-23)
        List<Object[]> hourlyActivity = auditLogRepository.countByHourOfDaySince(last7Days);
        Map<Integer, Long> activityByHour = hourlyActivity.stream()
            .collect(Collectors.toMap(
                row -> ((Number) row[0]).intValue(),
                row -> (Long) row[1],
                (a, b) -> a + b, // Merge function in case of duplicates
                () -> new TreeMap<>() // Use TreeMap to maintain order
            ));

        log.debug("Activity by hour - {} hours with activity", activityByHour.size());

        // ============================================
        // BUILD RESPONSE
        // ============================================
        
        AuditStatsResponse response = AuditStatsResponse.builder()
            // Widget 1
            .totalAuditLogs(totalAuditLogs)
            .last24Hours(logsLast24Hours)
            .last7Days(logsLast7Days)
            .last30Days(logsLast30Days)
            .criticalActionsLast7Days(criticalActionsLast7Days)
            .failedOperationsLast7Days(failedOperationsLast7Days)
            // Widget 2
            .actionBreakdown(actionBreakdown)
            // Widget 3
            .resourceActivity(resourceActivity)
            // Widget 4
            .criticalityBreakdown(criticalityBreakdown)
            .mostActiveUsers(mostActiveUsers)
            // Additional
            .recentCriticalActions(recentCriticalActions)
            .activityByHour(activityByHour)
            .generatedAt(LocalDateTime.now())
            .build();

        log.info("Audit statistics generated successfully");
        return response;
    }
    
    @Override
    @Transactional(readOnly = true)
    public Page<AuditLogResponse> getAllAuditLogs(AuditLogFilterRequest filters, Pageable pageable) {
        log.debug("Fetching audit logs with filters: {}", filters);
        
        Page<AuditLog> auditLogs = auditLogRepository.findByFilters(
            filters.getSearch(),
            filters.getUserId(),
            filters.getLocationId(),
            filters.getAction(),
            filters.getActions(),
            filters.getCriticality(),
            filters.getCriticalities(),
            filters.getResourceType(),
            filters.getResourceTypes(),
            filters.getEntityType(),
            filters.getEntityId(),
            filters.getIpAddress(),
            filters.getDateFrom(),
            filters.getDateTo(),
            pageable
        );
        
        return auditLogs.map(auditLogMapper::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<AuditLogResponse> getAuditLogsByUser(UUID userId, Pageable pageable) {
        log.debug("Fetching audit logs for user {} with pageable: {}", userId, pageable);
        
        Page<AuditLog> auditLogs = auditLogRepository.findByUserId(userId, pageable);
        
        return auditLogs.map(auditLogMapper::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditLogResponse> getEntityTimeline(String entityType, UUID entityId) {
        log.debug("Fetching timeline for entityType {} and entityId {}", entityType, entityId);
        
        List<AuditLog> auditLogs = auditLogRepository.findEntityTimeline(entityType, entityId);
        
        return auditLogs.stream()
                .map(auditLogMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditLogResponse> getUserActivityInPeriod(UUID userId, LocalDateTime startDate, LocalDateTime endDate) {
        log.debug("Fetching activity for user {} between {} and {}", userId, startDate, endDate);
        
        List<AuditLog> auditLogs = auditLogRepository.findUserActivityInPeriod(userId, startDate, endDate);
        
        return auditLogs.stream()
                .map(auditLogMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditLogResponse> getRecentActionsByType(AuditActionType action, LocalDateTime since) {
        log.debug("Fetching recent actions for type {} since {}", action, since);
        
        List<AuditLog> auditLogs = auditLogRepository.findRecentActionsByType(action, since);
        
        return auditLogs.stream()
                .map(auditLogMapper::toResponse)
                .collect(Collectors.toList());
    }
}