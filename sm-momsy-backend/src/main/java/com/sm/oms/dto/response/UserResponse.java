// src/main/java/com/sm/oms/dto/response/UserResponse.java
package com.sm.oms.dto.response;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import com.sm.oms.domain.entity.enums.Language;
import com.sm.oms.domain.entity.enums.UserRole;
import com.sm.oms.domain.entity.enums.UserStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
@Schema(description = "User information")
public class UserResponse {

    @Schema(description = "User ID", example = "a0000000-0000-0000-0000-000000000001")
    private UUID id;

    @Schema(description = "First name", example = "Ahmad")
    private String firstName;

    @Schema(description = "Last name", example = "Nazha")
    private String lastName;

    @Schema(description = "Email address", example = "ahmad.nazha@sm.com")
    private String email;

    @Schema(description = "Phone number", example = "+39 3349384484")
    private String phone;

    @Schema(description = "WhatsApp phone number", example = "+39 3349384484")
    private String whatsappPhone;

    @Schema(description = "User role", example = "ADMIN")
    private UserRole role;

    @Schema(description = "User status", example = "ACTIVE")
    private UserStatus status;

    @Schema(description = "Primary location")
    private LocationResponse primaryLocation;

    @Schema(description = "All assigned locations")
    private List<LocationResponse> locations;

    @Schema(description = "Interface language", example = "EN")
    private Language language;

    @Schema(description = "User permissions per resource")
    private Map<String, Map<String, Boolean>> permissions;

    @Schema(description = "Email notifications enabled", example = "true")
    private Boolean emailNotifications;

    @Schema(description = "WhatsApp notifications enabled", example = "false")
    private Boolean whatsappNotifications;

    @Schema(description = "In-app notifications enabled", example = "true")
    private Boolean inAppNotifications;

    @Schema(description = "Notification start time", example = "08:00")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime notificationStartTime;

    @Schema(description = "Notification end time", example = "20:00")
    @JsonFormat(pattern = "HH:mm")
    private LocalTime notificationEndTime;

    @Schema(description = "Last login timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime lastLogin;

    @Schema(description = "Last login IP address", example = "192.168.1.1")
    private String lastLoginIp;

    @Schema(description = "Last Password Change timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime lastPasswordChange;
    
    @Schema(description = "Number of failed login attempts", example = "0")
    private Integer failedAttempts;

    @Schema(description = "Account locked until")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime lockedUntil;

    @Schema(description = "Avatar URL", example = "https://example.com/avatar.jpg")
    private String avatar;

    @Schema(description = "Creation timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;

    @Schema(description = "User who created this record")
    private UUID createdBy;

    @Schema(description = "Last update timestamp")
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime updatedAt;

    @Schema(description = "User who last updated this record")
    private UUID updatedBy;
}