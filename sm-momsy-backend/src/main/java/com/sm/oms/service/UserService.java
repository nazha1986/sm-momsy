// src/main/java/com/sm/oms/service/UserService.java
package com.sm.oms.service;

import com.sm.oms.domain.entity.enums.UserRole;
import com.sm.oms.domain.entity.enums.UserStatus;
import com.sm.oms.dto.request.UserCreateRequest;
import com.sm.oms.dto.request.UserUpdateRequest;
import com.sm.oms.dto.response.PageResponse;
import com.sm.oms.dto.response.UserResponse;
import com.sm.oms.dto.response.UserStatsResponse;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Map;
import java.util.UUID;

public interface UserService {

	/**
	 * Get all users with filters and pagination
	 */
	PageResponse<UserResponse> getAllUsers(String search, UserRole role, UserStatus status, List<UUID> locationId, // Changed
																												// from
																												// Location
																												// enum
																												// to
																												// UUID
			Pageable pageable);

	/**
	 * Get user by ID
	 */
	UserResponse getUserById(UUID id);

	/**
	 * Create new user
	 */
	UserResponse createUser(UserCreateRequest request);

	/**
	 * Update existing user
	 */
	UserResponse updateUser(UUID id, UserUpdateRequest request);

	/**
	 * Soft delete user
	 */
	void deleteUser(UUID id);

	/**
	 * Toggle user status (ACTIVE <-> DISABLED)
	 */
	UserResponse toggleUserStatus(UUID id);

	/**
	 * Check if email is available
	 */
	boolean checkEmailAvailability(String email, UUID excludeUserId);

	/**
	 * Get user statistics
	 */
	UserStatsResponse getUserStats();

	/**
	 * Bulk update users
	 */
	void bulkUpdateUsers(List<UUID> userIds, UserUpdateRequest request);

	/**
	 * Bulk delete users
	 */
	void bulkDeleteUsers(List<UUID> userIds);

	/**
	 * Admin sends password reset link to user (24h validity)
	 * 
	 * @param id User ID to reset password for
	 * @return Success message with details
	 */
	Map<String, Object> adminResetPassword(UUID id);

	/**
	 * Unlock user account (reset failed attempts and remove lock)
	 * 
	 * @param id User ID to unlock
	 * @return Updated user response
	 */
	UserResponse unlockUserAccount(UUID id);

	/**
	 * Check admin reset rate limit
	 * 
	 * @param adminId Admin user ID
	 * @return true if within limit, false if exceeded
	 */
	boolean checkAdminResetRateLimit(UUID adminId);
}
