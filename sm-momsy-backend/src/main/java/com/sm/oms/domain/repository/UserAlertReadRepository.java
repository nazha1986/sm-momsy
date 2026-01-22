// src/main/java/com/sm/oms/domain/repository/UserAlertReadRepository.java
package com.sm.oms.domain.repository;

import com.sm.oms.domain.entity.UserAlertRead;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface UserAlertReadRepository extends JpaRepository<UserAlertRead, UUID> {
    
    boolean existsByUserIdAndAlertId(UUID userId, UUID alertId);
    
    @Query("SELECT uar.alert.id FROM UserAlertRead uar WHERE uar.user.id = :userId")
    List<UUID> findReadAlertIdsByUserId(@Param("userId") UUID userId);
    
    @Query("SELECT COUNT(uar) FROM UserAlertRead uar WHERE uar.user.id = :userId")
    long countByUserId(@Param("userId") UUID userId);
}
