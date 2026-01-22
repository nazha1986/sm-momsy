// src/main/java/com/sm/oms/domain/entity/User.java
package com.sm.oms.domain.entity;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

import org.hibernate.annotations.JdbcType;
import org.hibernate.annotations.SQLRestriction;
import org.hibernate.annotations.Type;
import org.hibernate.annotations.Where;
import org.hibernate.dialect.PostgreSQLEnumJdbcType;

import io.hypersistence.utils.hibernate.type.json.JsonBinaryType;
import com.sm.oms.domain.entity.enums.Language;
import com.sm.oms.domain.entity.enums.UserRole;
import com.sm.oms.domain.entity.enums.UserStatus;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "users", indexes = {
    @Index(name = "idx_users_email", columnList = "email"),
    @Index(name = "idx_users_status", columnList = "status"),
    @Index(name = "idx_users_role", columnList = "role"),
    @Index(name = "idx_users_primary_location", columnList = "primary_location_id"),
    @Index(name = "idx_users_last_login", columnList = "last_login")
})
@SQLRestriction("deleted_at IS NULL")
@Getter
@Setter
@NoArgsConstructor
public class User extends BaseEntity {

    /**
	 * 
	 */
	private static final long serialVersionUID = 1L;

	@Column(name = "first_name", nullable = false, length = 100)
    private String firstName;

    @Column(name = "last_name", nullable = false, length = 100)
    private String lastName;

    @Column(name = "email", nullable = false, unique = true, length = 255)
    private String email;

    @Column(name = "phone", length = 20)
    private String phone;

    @Column(name = "whatsapp_phone", length = 20)
    private String whatsappPhone;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false, columnDefinition = "user_role")
    @JdbcType(PostgreSQLEnumJdbcType.class)
    private UserRole role;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, columnDefinition = "user_status")
    @JdbcType(PostgreSQLEnumJdbcType.class)
    private UserStatus status;

    // Primary Location (Many-to-One)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "primary_location_id", nullable = false)
    private Location primaryLocation;

    // All assigned locations (Many-to-Many through UserLocation)
    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<UserLocation> userLocations = new HashSet<>();

    @Enumerated(EnumType.STRING)
    @Column(name = "language", nullable = false, columnDefinition = "language_type")
    @JdbcType(PostgreSQLEnumJdbcType.class)
    private Language language;

    @Type(JsonBinaryType.class)
    @Column(name = "permissions", columnDefinition = "jsonb", nullable = false)
    private Map<String, Map<String, Boolean>> permissions;

    @Column(name = "email_notifications", nullable = false)
    private Boolean emailNotifications = true;

    @Column(name = "whatsapp_notifications", nullable = false)
    private Boolean whatsappNotifications = false;

    @Column(name = "in_app_notifications", nullable = false)
    private Boolean inAppNotifications = true;

    @Column(name = "notification_start_time", nullable = false)
    private LocalTime notificationStartTime = LocalTime.of(8, 0);

    @Column(name = "notification_end_time", nullable = false)
    private LocalTime notificationEndTime = LocalTime.of(20, 0);

    @Column(name = "last_login")
    private LocalDateTime lastLogin;

    @Column(name = "last_password_change")
    private LocalDateTime lastPasswordChange;
    
    @Column(name = "last_login_ip", length = 45)
    private String lastLoginIp;

    @Column(name = "failed_attempts", nullable = false)
    private Integer failedAttempts = 0;

    @Column(name = "locked_until")
    private LocalDateTime lockedUntil;

    @Column(name = "avatar_url", length = 500)
    private String avatar;

    // Helper methods
    @Transient
    public String getFullName() {
        return firstName + " " + lastName;
    }

    @Transient
    public boolean isLocked() {
        return lockedUntil != null && lockedUntil.isAfter(LocalDateTime.now());
    }

    @Transient
    public boolean isActive() {
        return status == UserStatus.ACTIVE && !isLocked();
    }

    public void incrementFailedAttempts() {
        this.failedAttempts = (this.failedAttempts == null ? 0 : this.failedAttempts) + 1;
    }

    public void resetFailedAttempts() {
        this.failedAttempts = 0;
        this.lockedUntil = null;
    }

    public void lock(int durationMinutes) {
        this.lockedUntil = LocalDateTime.now().plusMinutes(durationMinutes);
    }

    // Helper methods for locations
    public void addLocation(Location location, boolean isPrimary) {
        UserLocation userLocation = new UserLocation();
        userLocation.setUser(this);
        userLocation.setLocation(location);
        userLocation.setIsPrimary(isPrimary);
        userLocations.add(userLocation);
    }

    public void removeLocation(Location location) {
        userLocations.removeIf(ul -> ul.getLocation().equals(location));
    }

    public Set<Location> getLocations() {
        Set<Location> locations = new HashSet<>();
        for (UserLocation ul : userLocations) {
            locations.add(ul.getLocation());
        }
        return locations;
    }
}