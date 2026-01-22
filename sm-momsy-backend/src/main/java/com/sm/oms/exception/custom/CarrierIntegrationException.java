 
// src/main/java/com/sm/oms/exception/custom/CarrierIntegrationException.java
package com.sm.oms.exception.custom;

import com.sm.oms.exception.ErrorCode;
import lombok.Getter;

@Getter
public class CarrierIntegrationException extends RuntimeException {
    /**
	 * 
	 */
	private static final long serialVersionUID = 1L;
	private final ErrorCode errorCode;

    public CarrierIntegrationException(ErrorCode errorCode) {
        super(errorCode.getMessage());
        this.errorCode = errorCode;
    }

    public CarrierIntegrationException(ErrorCode errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }
}