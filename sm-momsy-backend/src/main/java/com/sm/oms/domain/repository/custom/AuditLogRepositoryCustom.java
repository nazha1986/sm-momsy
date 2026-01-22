// src/main/java/com/sm/oms/domain/repository/custom/AuditLogRepositoryCustom.java
package com.sm.oms.domain.repository.custom;

import com.sm.oms.domain.entity.AuditLog;
import com.sm.oms.domain.entity.enums.AuditActionType;
import com.sm.oms.domain.entity.enums.AuditCriticality;
import com.sm.oms.domain.entity.enums.AuditResourceType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface AuditLogRepositoryCustom {

    Page<AuditLog> findByFilters(
        String search,
        UUID userId,
        UUID locationId,
        AuditActionType action,
        List<AuditActionType> actions,
        AuditCriticality criticality,
        List<AuditCriticality> criticalities,
        AuditResourceType resourceType,
        List<AuditResourceType> resourceTypes,
        String entityType,
        UUID entityId,
        String ipAddress,
        LocalDateTime dateFrom,
        LocalDateTime dateTo,
        Pageable pageable
    );
}