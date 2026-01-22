// src/main/java/com/sm/oms/domain/repository/custom/TrackingRepositoryCustom.java
package com.sm.oms.domain.repository.custom;

import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.domain.entity.enums.LifecycleState;
import com.sm.oms.domain.entity.enums.SystemState;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface TrackingRepositoryCustom {
    
    Page<TrackingContainer> findByFilters(
        String search,
        UUID carrierId,
        SystemState systemState,
        LifecycleState lifecycleState,
        List<UUID> locationIds,
        LocalDateTime createdFrom,
        LocalDateTime createdTo,
        Boolean hasAlerts,
        Integer etaDays,
        Pageable pageable
    );
}