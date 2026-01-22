// src/main/java/com/sm/oms/util/Constants.java
package com.sm.oms.util;

import java.util.UUID;

public final class Constants {

	private Constants() {
		throw new UnsupportedOperationException("Utility class");
	}

	public static final UUID SYSTEM_ADMIN_ID = UUID.fromString("a0000000-0000-0000-0000-000000000001");

	// Security
	public static final String TOKEN_PREFIX = "Bearer ";
	public static final String HEADER_STRING = "Authorization";
	public static final String REFRESH_TOKEN_HEADER = "X-Refresh-Token";

	// Cache Names
	public static final String CACHE_USERS = "users";
	public static final String CACHE_USER_PERMISSIONS = "user_permissions";
	public static final String CACHE_USER_STATS = "user_stats";

	// Default Values
	public static final int DEFAULT_PAGE_SIZE = 20;
	public static final int MAX_PAGE_SIZE = 100;
	public static final String DEFAULT_SORT_FIELD = "createdAt";
	public static final String DEFAULT_SORT_DIRECTION = "DESC";

	// Validation
	public static final int PASSWORD_MIN_LENGTH = 8;
	public static final int PASSWORD_MAX_LENGTH = 128;
	public static final String PASSWORD_PATTERN = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$";
	public static final String EMAIL_PATTERN = "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$";
	public static final String PHONE_PATTERN = "^(\\+\\d{1,3}|00\\d{1,3})?[-\\s\\.]?(\\(?\\d{1,3}\\)?[-\\s\\.]?){0,5}\\d{4,10}$";

	// Time
	public static final int TOKEN_EXPIRATION_MINUTES = 1440; // 24 hours
	public static final int REFRESH_TOKEN_EXPIRATION_DAYS = 7;
	public static final int LOCKOUT_DURATION_MINUTES = 15;
	public static final int MAX_LOGIN_ATTEMPTS = 5;

	// API Paths
	public static final String API_V1 = "/api/v1";
	public static final String AUTH_PATH = API_V1 + "/auth";
	public static final String USERS_PATH = API_V1 + "/users";

	// Roles
	public static final String ROLE_ADMIN = "ADMIN";
	public static final String ROLE_OPERATOR = "OPERATOR";
	public static final String ROLE_VIEWER = "VIEWER";

	// Permissions
	public static final String PERMISSION_VIEW = "view";
	public static final String PERMISSION_CREATE = "create";
	public static final String PERMISSION_EDIT = "edit";
	public static final String PERMISSION_DELETE = "delete";

	// Aggiungi queste costanti a Constants.java
	public static final String CACHE_ENUMERATIONS = "enumerations";
	public static final String CACHE_LOCATIONS = "locations";
	public static final String CACHE_LOCATIONS_ACTIVE = "locations_active";
	public static final String CACHE_PORTS = "ports";

	// Password Recovery
	public static final int OTP_EXPIRATION_MINUTES = 10;
	public static final int RESET_TOKEN_EXPIRATION_MINUTES = 15;
	public static final int MAX_OTP_REQUESTS_PER_15_MIN = 3;
	public static final int MAX_OTP_VERIFICATION_ATTEMPTS = 5;

	// Admin Password Reset
	public static final String CACHE_ADMIN_RESET_TOKENS = "admin_reset_tokens";
	public static final int ADMIN_RESET_TOKEN_EXPIRATION_HOURS = 24;
	public static final int ADMIN_RESET_MAX_PER_HOUR = 10;

	// Track Container Cache Names
	public static final String CACHE_TRACKINGS = "trackings";
	public static final String CACHE_TRACKING_STATS = "tracking_stats";
	public static final String CACHE_CARRIERS = "carriers";

	// Track Container Defaults
	public static final int DEFAULT_MAX_DURATION_DAYS = 60;
	public static final int DEFAULT_CHECK_FREQUENCY = 2;
	public static final int DEFAULT_ETA_THRESHOLD_DAYS = 7;
	
	public static final String CACHE_GEO_LOCATIONS = "geo_locations";
}