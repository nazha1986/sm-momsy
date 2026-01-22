// src/main/java/com/sm/oms/domain/entity/Port.java
package com.sm.oms.domain.entity;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(name = "ports")
public class Port implements Serializable{
    
    /**
	 * 
	 */
	private static final long serialVersionUID = 1L;

	@Id
    @Column(name = "port_number", length = 20)
    private String portNumber;
    
    @Column(name = "port_name", nullable = false)
    private String portName;
    
    @Column(name = "region_number", length = 20)
    private String regionNumber;
    
    @Column(name = "region_name")
    private String regionName;
    
    @Column(name = "country_code", length = 10)
    private String countryCode;
    
    @Column(name = "country_name")
    private String countryName;
    
    @Column(precision = 10, scale = 6)
    private BigDecimal latitude;
    
    @Column(precision = 10, scale = 6)
    private BigDecimal longitude;
    
    // ✅ ADD: Created timestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}