// src/main/java/com/sm/oms/domain/repository/CarrierRepository.java
package com.sm.oms.domain.repository;

import com.sm.oms.domain.entity.Carrier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CarrierRepository extends JpaRepository<Carrier, UUID> {
    
    Optional<Carrier> findByCode(String code);
    
    boolean existsByCode(String code);
    
    @Query("SELECT c FROM Carrier c WHERE c.isActive = true ORDER BY c.name")
    List<Carrier> findAllActive();
    
    @Query("SELECT c FROM Carrier c WHERE c.isActive = true AND c.apiEnabled = true ORDER BY c.name")
    List<Carrier> findAllActiveWithApi();
}