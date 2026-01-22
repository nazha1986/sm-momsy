// src/main/java/com/sm/oms/service/impl/TrackingAlertServiceImpl.java
package com.sm.oms.service.impl;

import com.sm.oms.domain.entity.TrackingAlert;
import com.sm.oms.domain.entity.User;
import com.sm.oms.domain.entity.UserAlertRead;
import com.sm.oms.domain.entity.enums.AlertSeverity;
import com.sm.oms.domain.entity.enums.AlertType;
import com.sm.oms.domain.repository.TrackingAlertRepository;
import com.sm.oms.domain.repository.UserAlertReadRepository;
import com.sm.oms.domain.repository.UserRepository;
import com.sm.oms.dto.mapper.TrackingAlertMapper;
import com.sm.oms.dto.response.TrackingAlertResponse;
import com.sm.oms.exception.ErrorCode;
import com.sm.oms.exception.custom.ResourceNotFoundException;
import com.sm.oms.exception.custom.ValidationException;
import com.sm.oms.security.SecurityUtils;
import com.sm.oms.service.TrackingAlertService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class TrackingAlertServiceImpl implements TrackingAlertService {

    private final TrackingAlertRepository alertRepository;
    private final UserAlertReadRepository userAlertReadRepository;
    private final UserRepository userRepository;
    private final TrackingAlertMapper alertMapper;

    @Override
    @Transactional(readOnly = true)
    public Page<TrackingAlertResponse> getAllAlerts(
        AlertSeverity severity,
        AlertType alertType,
        Boolean resolved,
        LocalDateTime dateFrom,
        LocalDateTime dateTo,
        Pageable pageable
    ) {
        log.debug("Fetching alerts with filters");

        // Get user's accessible location IDs
        List<UUID> locationIds = getEffectiveLocationIds();

        // TODO: Implement custom query with filters
        // For now, get all unresolved alerts by location
        List<TrackingAlert> alerts = alertRepository.findUnresolvedByLocationIds(locationIds);

        // Apply filters manually (should be in repository)
        if (severity != null) {
            alerts = alerts.stream()
                .filter(a -> a.getSeverity() == severity)
                .collect(Collectors.toList());
        }

        if (alertType != null) {
            alerts = alerts.stream()
                .filter(a -> a.getAlertType() == alertType)
                .collect(Collectors.toList());
        }

        if (resolved != null) {
            alerts = alerts.stream()
                .filter(a -> a.getResolved() == resolved)
                .collect(Collectors.toList());
        }

        // Convert to responses
        List<TrackingAlertResponse> responses = alertMapper.toResponseList(alerts);
        enrichAlertsWithReadStatus(responses);

        // Manual pagination
        int start = (int) pageable.getOffset();
        int end = Math.min((start + pageable.getPageSize()), responses.size());
        List<TrackingAlertResponse> pageContent = responses.subList(start, end);

        return new PageImpl<>(pageContent, pageable, responses.size());
    }

    @Override
    @Transactional(readOnly = true)
    public List<TrackingAlertResponse> getUnresolvedAlerts(Integer limit) {
        log.debug("Fetching unresolved alerts");

        List<UUID> locationIds = getEffectiveLocationIds();
        List<TrackingAlert> alerts = alertRepository.findUnresolvedByLocationIds(locationIds);

        if (limit != null && limit > 0 && alerts.size() > limit) {
            alerts = alerts.subList(0, limit);
        }

        List<TrackingAlertResponse> responses = alertMapper.toResponseList(alerts);
        enrichAlertsWithReadStatus(responses);

        return responses;
    }

    @Override
    @Transactional(readOnly = true)
    public List<TrackingAlertResponse> getAlertsByTrackingId(UUID trackingId) {
        log.debug("Fetching alerts for tracking: {}", trackingId);

        List<TrackingAlert> alerts = alertRepository.findByTrackingIdOrderByCreatedAtDesc(trackingId);
        List<TrackingAlertResponse> responses = alertMapper.toResponseList(alerts);
        enrichAlertsWithReadStatus(responses);

        return responses;
    }

    @Override
    @Transactional
    public void resolveAlert(UUID alertId) {
        log.info("Resolving alert: {}", alertId);

        TrackingAlert alert = alertRepository.findById(alertId)
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.USER_NOT_FOUND,
                "Alert not found with id: " + alertId
            ));

        User currentUser = getCurrentUser();
        alert.resolve(currentUser);
        alertRepository.save(alert);

        log.info("Alert resolved successfully: {}", alertId);
    }

    @Override
    @Transactional
    public void markAlertAsRead(UUID alertId) {
        log.debug("Marking alert as read: {}", alertId);

        TrackingAlert alert = alertRepository.findById(alertId)
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.USER_NOT_FOUND,
                "Alert not found with id: " + alertId
            ));

        User currentUser = getCurrentUser();

        if (!userAlertReadRepository.existsByUserIdAndAlertId(currentUser.getId(), alertId)) {
            UserAlertRead read = new UserAlertRead();
            read.setUser(currentUser);
            read.setAlert(alert);
            userAlertReadRepository.save(read);
            
            log.debug("Alert marked as read: {}", alertId);
        }
    }

    @Override
    @Transactional
    public void bulkResolveAlerts(List<UUID> alertIds) {
        log.info("Bulk resolving {} alerts", alertIds.size());

        User currentUser = getCurrentUser();

        for (UUID alertId : alertIds) {
            try {
                TrackingAlert alert = alertRepository.findById(alertId).orElse(null);
                if (alert != null) {
                    alert.resolve(currentUser);
                    alertRepository.save(alert);
                }
            } catch (Exception ex) {
                log.error("Failed to resolve alert: {}", alertId, ex);
            }
        }

        log.info("Bulk resolve completed");
    }

    // ==================== PRIVATE HELPER METHODS ====================

    private List<UUID> getEffectiveLocationIds() {
        if (SecurityUtils.isAdmin()) {
            return List.of(); // Empty list means no filter for admin
        }

        User currentUser = getCurrentUser();
        return currentUser.getUserLocations().stream()
            .map(ul -> ul.getLocation().getId())
            .collect(Collectors.toList());
    }

    private User getCurrentUser() {
        UUID userId = SecurityUtils.getCurrentUserId()
            .orElseThrow(() -> new ValidationException(
                ErrorCode.UNAUTHORIZED_ACCESS,
                Map.of("user", "User authentication required")
            ));

        return userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.USER_NOT_FOUND,
                "User not found with id: " + userId
            ));
    }

    private void enrichAlertsWithReadStatus(List<TrackingAlertResponse> alerts) {
        if (alerts.isEmpty()) {
            return;
        }

        User currentUser = getCurrentUser();
        List<UUID> readAlertIds = userAlertReadRepository.findReadAlertIdsByUserId(currentUser.getId());
        Set<UUID> readSet = Set.copyOf(readAlertIds);

        for (TrackingAlertResponse alert : alerts) {
            alert.setIsRead(readSet.contains(alert.getId()));
        }
    }
}