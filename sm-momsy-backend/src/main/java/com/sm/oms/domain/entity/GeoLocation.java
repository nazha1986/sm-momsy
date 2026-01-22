// src/main/java/com/sm/oms/domain/entity/GeoLocation.java
package com.sm.oms.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "geo_locations", indexes = {
    @Index(name = "idx_geo_locations_code", columnList = "location_code"),
    @Index(name = "idx_geo_locations_name", columnList = "location_name"),
    @Index(name = "idx_geo_locations_country", columnList = "country_code")
})
@Getter
@Setter
@NoArgsConstructor
public class GeoLocation implements Serializable{
    
    /**
	 * 
	 */
	private static final long serialVersionUID = 1L;

	@Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;
    
    @Column(name = "location_code", length = 50, unique = true)
    private String locationCode;
    
    @Column(name = "location_name", nullable = false)
    private String locationName;
    
    @Column(name = "country_code", length = 10)
    private String countryCode;
    
    @Column(name = "country_name", length = 100)
    private String countryName;
    
    @Column(name = "region_name", length = 100)
    private String regionName;
    
    @Column(precision = 10, scale = 6)
    private BigDecimal latitude;
    
    @Column(precision = 10, scale = 6)
    private BigDecimal longitude;
    
    @Column(length = 50)
    private String source; // NOMINATIM, MANUAL, CARRIER
    
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }
    
    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}