// src/main/java/com/sm/oms/domain/entity/Carrier.java
package com.sm.oms.domain.entity;

import io.hypersistence.utils.hibernate.type.json.JsonBinaryType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.SQLRestriction;
import org.hibernate.annotations.Type;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "carriers", indexes = {
    @Index(name = "idx_carriers_code", columnList = "code"),
    @Index(name = "idx_carriers_is_active", columnList = "is_active")
})
@SQLRestriction("deleted_at IS NULL")
@Getter
@Setter
@NoArgsConstructor
public class Carrier {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "code", nullable = false, unique = true, length = 10)
    private String code;

    @Column(name = "name", nullable = false, length = 100)
    private String name;

    @Column(name = "api_enabled", nullable = false)
    private Boolean apiEnabled = false;

    @Column(name = "api_base_url", length = 500)
    private String apiBaseUrl;

    @Column(name = "logo_url", length = 500)
    private String logoUrl;

    @Type(JsonBinaryType.class)
    @Column(name = "api_config", columnDefinition = "jsonb")
    private Map<String, Object> apiConfig;

    @Type(JsonBinaryType.class)
    @Column(name = "polling_config", columnDefinition = "jsonb")
    private Map<String, Object> pollingConfig;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public void softDelete() {
        this.deletedAt = LocalDateTime.now();
    }

    public boolean isDeleted() {
        return deletedAt != null;
    }
}
