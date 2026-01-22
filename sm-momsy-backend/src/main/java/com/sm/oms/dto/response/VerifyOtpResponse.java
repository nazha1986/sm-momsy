// src/main/java/com/sm/oms/dto/response/VerifyOtpResponse.java
package com.sm.oms.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
@Schema(description = "Response for OTP verification")
public class VerifyOtpResponse {

    @Schema(description = "Success status", example = "true")
    private Boolean success;

    @Schema(description = "Response message", example = "OTP verified successfully")
    private String message;

    @Schema(description = "Temporary reset token for password change", example = "550e8400-e29b-41d4-a716-446655440000")
    private String resetToken;

    @Schema(description = "Reset token expiration time in seconds", example = "900")
    private Integer expiresIn;
}