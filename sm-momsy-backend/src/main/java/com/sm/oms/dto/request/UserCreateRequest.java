// src/main/java/com/sm/oms/dto/request/UserCreateRequest.java
package com.sm.oms.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import com.sm.oms.domain.entity.enums.Language;
import com.sm.oms.domain.entity.enums.UserRole;
import com.sm.oms.domain.entity.enums.UserStatus;
import com.sm.oms.util.Constants;
import jakarta.validation.constraints.*;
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
@Schema(description = "Request to create a new user")
public class UserCreateRequest {

    @Schema(description = "First name", example = "Ahmad", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotBlank(message = "First name is required")
    @Size(max = 100, message = "First name must not exceed 100 characters")
    private String firstName;

    @Schema(description = "Last name", example = "Nazha", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotBlank(message = "Last name is required")
    @Size(max = 100, message = "Last name must not exceed 100 characters")
    private String lastName;

    @Schema(description = "Email address", example = "ahmad.nazha@sm.com", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    @Pattern(regexp = Constants.EMAIL_PATTERN, message = "Invalid email format")
    private String email;

    @Schema(description = "Phone number", example = "+39 3349384484")
    @Pattern(regexp = Constants.PHONE_PATTERN, message = "Invalid phone format")
    private String phone;

    @Schema(description = "WhatsApp phone number", example = "+39 3349384484")
    @Pattern(regexp = Constants.PHONE_PATTERN, message = "Invalid WhatsApp phone format")
    private String whatsappPhone;

    @Schema(description = "Password", example = "SecurePass@123", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotBlank(message = "Password is required")
    @Size(min = Constants.PASSWORD_MIN_LENGTH, max = Constants.PASSWORD_MAX_LENGTH,
          message = "Password must be between 8 and 128 characters")
    @Pattern(regexp = Constants.PASSWORD_PATTERN,
             message = "Password must contain at least one uppercase letter, one lowercase letter, one digit, and one special character")
    private String password;

    @Schema(description = "User role", example = "OPERATOR", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull(message = "Role is required")
    private UserRole role;

    @Schema(description = "User status", example = "ACTIVE")
    @Builder.Default
    private UserStatus status = UserStatus.ACTIVE;

    @Schema(description = "Primary location ID", example = "123e4567-e89b-12d3-a456-426614174000", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull(message = "Primary location is required")
    private UUID primaryLocationId;

    @Schema(description = "Additional location IDs (optional)", example = "[\"123e4567-e89b-12d3-a456-426614174001\"]")
    private List<UUID> locationIds;

    @Schema(description = "Interface language", example = "EN", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull(message = "Language is required")
    private Language language;

    @Schema(description = "User permissions per resource")
    private Map<String, Map<String, Boolean>> permissions;

    @Schema(description = "Enable email notifications", example = "true")
    @Builder.Default
    private Boolean emailNotifications = true;

    @Schema(description = "Enable WhatsApp notifications", example = "false")
    @Builder.Default
    private Boolean whatsappNotifications = false;

    @Schema(description = "Enable in-app notifications", example = "true")
    @Builder.Default
    private Boolean inAppNotifications = true;

    @Schema(description = "Notification start time", example = "08:00")
    @Builder.Default
    private LocalTime notificationStartTime = LocalTime.of(8, 0);

    @Schema(description = "Notification end time", example = "20:00")
    @Builder.Default
    private LocalTime notificationEndTime = LocalTime.of(20, 0);

    @Schema(description = "Avatar URL", example = "https://example.com/avatar.jpg")
    private String avatar;
}