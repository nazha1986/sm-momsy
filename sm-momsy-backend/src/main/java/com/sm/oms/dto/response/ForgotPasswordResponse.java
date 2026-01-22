// src/main/java/com/sm/oms/dto/response/ForgotPasswordResponse.java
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
@Schema(description = "Response for password reset request")
public class ForgotPasswordResponse {

    @Schema(description = "Success status", example = "true")
    private Boolean success;

    @Schema(description = "Response message", example = "OTP sent to your email")
    private String message;

    @Schema(description = "OTP expiration time in seconds", example = "600")
    private Integer expiresIn;
}