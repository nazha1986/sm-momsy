// AuditLogMapper.java
package com.sm.oms.dto.mapper;

import com.sm.oms.domain.entity.AuditLog;
import com.sm.oms.dto.response.AuditLogResponse;
import org.springframework.stereotype.Component;

@Component
public class AuditLogMapper {

    public AuditLogResponse toResponse(AuditLog entity) {
        if (entity == null) {
            return null;
        }

        return AuditLogResponse.builder()
                .id(entity.getId())
                .userId(entity.getUser() != null ? entity.getUser().getId() : null)
                .userName(entity.getUser() != null ? 
                    entity.getUser().getFirstName() + " " + entity.getUser().getLastName() : null)
                .userEmail(entity.getUser() != null ? entity.getUser().getEmail() : null)
                .locationId(entity.getLocation() != null ? entity.getLocation().getId() : null)
                .locationName(entity.getLocation() != null ? entity.getLocation().getName() : null)
                .action(entity.getAction())
                .criticality(entity.getCriticality())
                .resourceType(entity.getResourceType())
                .entityType(entity.getEntityType())
                .entityId(entity.getEntityId())
                .oldValues(entity.getOldValues())
                .newValues(entity.getNewValues())
                .changesSummary(entity.getChangesSummary())
                .message(entity.getMessage())
                .ipAddress(entity.getIpAddress())
                .userAgent(entity.getUserAgent())
                .requestUrl(entity.getRequestUrl())
                .requestMethod(entity.getRequestMethod())
                .createdAt(entity.getCreatedAt())
                .build();
    }
}