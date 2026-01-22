package com.sm.oms.domain.repository;

import com.sm.oms.domain.entity.Location;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LocationRepository extends JpaRepository<Location, UUID> {
    
    Optional<Location> findByCode(String code);
    
    List<Location> findByIsActiveTrue();
    
    boolean existsByCode(String code);
    
    @Query("SELECT l FROM Location l WHERE l.isActive = true ORDER BY l.name")
    List<Location> findAllActive();
}