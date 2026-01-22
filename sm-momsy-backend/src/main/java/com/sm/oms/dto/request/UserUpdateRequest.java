// src/main/java/com/sm/oms/dto/request/UserUpdateRequest.java
package com.sm.oms.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import com.sm.oms.domain.entity.enums.Language;
import com.sm.oms.domain.entity.enums.UserRole;
import com.sm.oms.domain.entity.enums.UserStatus;
import com.sm.oms.util.Constants;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request to update an existing user")
public class UserUpdateRequest {

    @Schema(description = "First name", example = "Ahmad")
    @Size(max = 100, message = "First name must not exceed 100 characters")
    private String firstName;

    @Schema(description = "Last name", example = "Nazha")
    @Size(max = 100, message = "Last name must not exceed 100 characters")
    private String lastName;

    @Schema(description = "Email address", example = "ahmad.nazha@sm.com")
    @Email(message = "Invalid email format")
    @Pattern(regexp = Constants.EMAIL_PATTERN, message = "Invalid email format")
    private String email;

    @Schema(description = "Phone number", example = "+39 3349384484")
    @Pattern(regexp = Constants.PHONE_PATTERN, message = "Invalid phone format")
    private String phone;

    @Schema(description = "WhatsApp phone number", example = "+39 3349384484")
    @Pattern(regexp = Constants.PHONE_PATTERN, message = "Invalid WhatsApp phone format")
    private String whatsappPhone;

    @Schema(description = "User role", example = "OPERATOR")
    private UserRole role;

    @Schema(description = "User status", example = "ACTIVE")
    private UserStatus status;

    @Schema(description = "Primary location ID", example = "123e4567-e89b-12d3-a456-426614174000")
    private UUID primaryLocationId;

    @Schema(description = "All location IDs (replaces existing)", example = "[\"123e4567-e89b-12d3-a456-426614174000\"]")
    private List<UUID> locationIds;

    @Schema(description = "Interface language", example = "EN")
    private Language language;

    @Schema(description = "User permissions per resource")
    private Map<String, Map<String, Boolean>> permissions;

    @Schema(description = "Enable email notifications", example = "true")
    private Boolean emailNotifications;

    @Schema(description = "Enable WhatsApp notifications", example = "false")
    private Boolean whatsappNotifications;

    @Schema(description = "Enable in-app notifications", example = "true")
    private Boolean inAppNotifications;

    @Schema(description = "Notification start time", example = "08:00")
    private LocalTime notificationStartTime;

    @Schema(description = "Notification end time", example = "20:00")
    private LocalTime notificationEndTime;

    @Schema(description = "Avatar URL", example = "https://example.com/avatar.jpg")
    private String avatar;
}