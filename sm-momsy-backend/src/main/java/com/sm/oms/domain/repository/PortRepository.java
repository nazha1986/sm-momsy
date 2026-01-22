// src/main/java/com/sm/oms/domain/repository/PortRepository.java
package com.sm.oms.domain.repository;

import com.sm.oms.domain.entity.Port;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PortRepository extends JpaRepository<Port, String> {
    
    /**
     * Find port by port number (case-insensitive)
     * Port numbers are typically uppercase (e.g., "CNSHA")
     */
    @Query("SELECT p FROM Port p WHERE UPPER(p.portNumber) = UPPER(:portNumber)")
    Optional<Port> findByPortNumber(@Param("portNumber") String portNumber);
    
    /**
     * ✅ FIXED: Search by port name (case-insensitive, exact match)
     * Uses LOWER() for case-insensitive comparison
     */
    @Query("SELECT p FROM Port p WHERE LOWER(TRIM(p.portName)) = LOWER(TRIM(:portName))")
    List<Port> searchByPortNameExact(@Param("portName") String portName);
    
    /**
     * ✅ FIXED: Search by port name (case-insensitive, contains match)
     * For fuzzy searching - use this when you want partial matches
     */
    @Query("SELECT p FROM Port p WHERE LOWER(p.portName) LIKE LOWER(CONCAT('%', :portName, '%'))")
    List<Port> searchByPortName(@Param("portName") String portName);
    
    /**
     * Find ports by country code (case-insensitive)
     */
    @Query("SELECT p FROM Port p WHERE UPPER(p.countryCode) = UPPER(:countryCode)")
    List<Port> findByCountryCode(@Param("countryCode") String countryCode);
    
    /**
     * ✅ NEW: Check if port exists by name (case-insensitive)
     */
    @Query("SELECT COUNT(p) > 0 FROM Port p WHERE LOWER(TRIM(p.portName)) = LOWER(TRIM(:portName))")
    boolean existsByPortName(@Param("portName") String portName);
    
    /**
     * ✅ NEW: Find all ports with similar names (for deduplication checks)
     * Returns ports where name similarity might cause confusion
     */
    @Query("SELECT p FROM Port p WHERE " +
           "LOWER(p.portName) LIKE LOWER(CONCAT('%', :searchTerm, '%')) OR " +
           "LOWER(:searchTerm) LIKE LOWER(CONCAT('%', p.portName, '%'))")
    List<Port> findSimilarByName(@Param("searchTerm") String searchTerm);
}