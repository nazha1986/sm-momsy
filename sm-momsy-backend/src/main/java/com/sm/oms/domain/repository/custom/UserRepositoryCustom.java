// src/main/java/com/sm/oms/domain/repository/custom/UserRepositoryCustom.java
package com.sm.oms.domain.repository.custom;

import com.sm.oms.domain.entity.User;
import com.sm.oms.domain.entity.enums.UserRole;
import com.sm.oms.domain.entity.enums.UserStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface UserRepositoryCustom {
    
    Page<User> findByFilters(
            String search,
            UserRole role,
            UserStatus status,
            List<UUID> locationId, // Changed from Location enum to UUID
            Pageable pageable
    );
}
