// src/main/java/com/sm/oms/exception/custom/ValidationException.java
package com.sm.oms.exception.custom;

import com.sm.oms.exception.ErrorCode;
import lombok.Getter;

import java.util.Map;

@Getter
public class ValidationException extends RuntimeException {
    /**
	 * 
	 */
	private static final long serialVersionUID = 1L;
	private final ErrorCode errorCode;
    private final Map<String, String> validationErrors;

    public ValidationException(ErrorCode errorCode, Map<String, String> validationErrors) {
        super(errorCode.getMessage());
        this.errorCode = errorCode;
        this.validationErrors = validationErrors;
    }
}