 
// src/main/java/com/sm/oms/exception/ErrorCode.java
package com.sm.oms.exception;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {
    
    // Authentication & Authorization (1xxx)
    INVALID_CREDENTIALS("1001", "Invalid email or password", HttpStatus.UNAUTHORIZED),
    ACCOUNT_LOCKED("1002", "Account is temporarily locked due to multiple failed login attempts", HttpStatus.UNAUTHORIZED),
    ACCOUNT_DISABLED("1003", "Account is disabled", HttpStatus.FORBIDDEN),
    TOKEN_EXPIRED("1004", "Token has expired", HttpStatus.UNAUTHORIZED),
    TOKEN_INVALID("1005", "Invalid token", HttpStatus.UNAUTHORIZED),
    UNAUTHORIZED_ACCESS("1006", "Unauthorized access", HttpStatus.FORBIDDEN),
    INSUFFICIENT_PERMISSIONS("1007", "Insufficient permissions for this operation", HttpStatus.FORBIDDEN),
    
    // User Management (2xxx)
    USER_NOT_FOUND("2001", "User not found", HttpStatus.NOT_FOUND),
    USER_ALREADY_EXISTS("2002", "User with this email already exists", HttpStatus.CONFLICT),
    INVALID_USER_DATA("2003", "Invalid user data", HttpStatus.BAD_REQUEST),
    CANNOT_DELETE_SELF("2004", "Cannot delete your own account", HttpStatus.BAD_REQUEST),
    CANNOT_MODIFY_LAST_ADMIN("2005", "Cannot modify the last admin user", HttpStatus.BAD_REQUEST),
    EMAIL_ALREADY_IN_USE("2006", "Email is already in use", HttpStatus.CONFLICT),
    WEAK_PASSWORD("2007", "Password does not meet security requirements", HttpStatus.BAD_REQUEST),
    
    // Validation (3xxx)
    VALIDATION_ERROR("3001", "Validation failed", HttpStatus.BAD_REQUEST),
    INVALID_EMAIL_FORMAT("3002", "Invalid email format", HttpStatus.BAD_REQUEST),
    INVALID_PHONE_FORMAT("3003", "Invalid phone format", HttpStatus.BAD_REQUEST),
    REQUIRED_FIELD_MISSING("3004", "Required field is missing", HttpStatus.BAD_REQUEST),
    INVALID_ENUM_VALUE("3005", "Invalid enum value", HttpStatus.BAD_REQUEST),
    INVALID_DATE_RANGE("3006", "Invalid date range", HttpStatus.BAD_REQUEST),
    
    // System (9xxx)
    INTERNAL_SERVER_ERROR("9001", "Internal server error", HttpStatus.INTERNAL_SERVER_ERROR),
    SERVICE_UNAVAILABLE("9002", "Service temporarily unavailable", HttpStatus.SERVICE_UNAVAILABLE),
    DATABASE_ERROR("9003", "Database error occurred", HttpStatus.INTERNAL_SERVER_ERROR),
    EXTERNAL_SERVICE_ERROR("9004", "External service error", HttpStatus.BAD_GATEWAY),

	// Aggiungi questi error codes in ErrorCode.java

	// Password Recovery (4xxx)
	OTP_EXPIRED("4001", "OTP code has expired", HttpStatus.BAD_REQUEST),
	OTP_INVALID("4002", "Invalid OTP code", HttpStatus.BAD_REQUEST),
	OTP_MAX_ATTEMPTS("4003", "Maximum OTP verification attempts exceeded", HttpStatus.BAD_REQUEST),
	RATE_LIMIT_EXCEEDED("4004", "Rate limit exceeded. Please try again later", HttpStatus.TOO_MANY_REQUESTS),
	RESET_TOKEN_INVALID("4005", "Invalid or expired reset token", HttpStatus.BAD_REQUEST),
	NO_PENDING_OTP("4006", "No pending OTP request found", HttpStatus.NOT_FOUND),
	
	//Tracking
    TRACKING_ALREADY_IN_USE("5001", "Tracking Number is already in use", HttpStatus.CONFLICT),
    TRACKING_NOT_FOUND("5002", "Tracking not found", HttpStatus.NOT_FOUND),
    ALERT_NOT_FOUND("5003", "Alert not found", HttpStatus.NOT_FOUND),
    LOCATION_NOT_FOUND("5004", "Location not found", HttpStatus.NOT_FOUND),
    CARRIER_NOT_FOUND("5005", "Carrier not found", HttpStatus.NOT_FOUND),
    PORT_NOT_FOUND("5006", "Port not found", HttpStatus.NOT_FOUND),
    CARRIER_INTEGRATION_ERROR("5007", "Carrier Integration error", HttpStatus.NOT_FOUND),

	CANNOT_DELETE_SYSTEM_ADMIN("9999", "Cannot delete system administrator", HttpStatus.FORBIDDEN)

	;
    private final String code;
    private final String message;
    private final HttpStatus httpStatus;
}