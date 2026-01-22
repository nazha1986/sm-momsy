package com.sm.oms.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import com.sm.oms.util.Constants;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request to reset password with admin token")
public class AdminResetPasswordRequest {

    @Schema(
        description = "Admin reset token from email", 
        example = "550e8400-e29b-41d4-a716-446655440000",
        requiredMode = Schema.RequiredMode.REQUIRED
    )
    @NotBlank(message = "Reset token is required")
    private String token;

    @Schema(description = "User email address", example = "user@sm.com", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    private String email;
    
    @Schema(
        description = "New password", 
        example = "NewSecure@Pass123",
        requiredMode = Schema.RequiredMode.REQUIRED
    )
    @NotBlank(message = "New password is required")
    @Size(
        min = Constants.PASSWORD_MIN_LENGTH,
        max = Constants.PASSWORD_MAX_LENGTH,
        message = "Password must be between 8 and 128 characters"
    )
    @Pattern(
        regexp = Constants.PASSWORD_PATTERN,
        message = "Password must contain at least one uppercase letter, one lowercase letter, one digit, and one special character"
    )
    private String newPassword;

    @Schema(
        description = "Confirm new password",
        example = "NewSecure@Pass123",
        requiredMode = Schema.RequiredMode.REQUIRED
    )
    @NotBlank(message = "Password confirmation is required")
    private String confirmPassword;
}