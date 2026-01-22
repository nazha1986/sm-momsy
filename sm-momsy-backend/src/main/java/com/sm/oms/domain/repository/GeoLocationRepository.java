// src/main/java/com/sm/oms/domain/repository/GeoLocationRepository.java
package com.sm.oms.domain.repository;

import com.sm.oms.domain.entity.GeoLocation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface GeoLocationRepository extends JpaRepository<GeoLocation, UUID> {
    
    Optional<GeoLocation> findByLocationCode(String locationCode);
    
    @Query("SELECT g FROM GeoLocation g WHERE LOWER(TRIM(g.locationName)) = LOWER(TRIM(:locationName))")
    List<GeoLocation> searchByLocationNameExact(@Param("locationName") String locationName);
    
    @Query("SELECT g FROM GeoLocation g WHERE LOWER(g.locationName) LIKE LOWER(CONCAT('%', :locationName, '%'))")
    List<GeoLocation> searchByLocationName(@Param("locationName") String locationName);
    
    @Query("SELECT COUNT(g) > 0 FROM GeoLocation g WHERE LOWER(TRIM(g.locationName)) = LOWER(TRIM(:locationName))")
    boolean existsByLocationName(@Param("locationName") String locationName);
}