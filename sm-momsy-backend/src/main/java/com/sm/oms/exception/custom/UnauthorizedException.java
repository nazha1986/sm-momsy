// src/main/java/com/sm/oms/exception/custom/UnauthorizedException.java
package com.sm.oms.exception.custom;

import com.sm.oms.exception.ErrorCode;
import lombok.Getter;

@Getter
public class UnauthorizedException extends RuntimeException {
	/**
	 * 
	 */
	private static final long serialVersionUID = 1L;
	private final ErrorCode errorCode;

	public UnauthorizedException(ErrorCode errorCode) {
		super(errorCode.getMessage());
		this.errorCode = errorCode;
	}

	public UnauthorizedException(ErrorCode errorCode, String message) {
		super(message);
		this.errorCode = errorCode;
	}
}