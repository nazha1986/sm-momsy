package com.sm.oms.service.impl;

import com.sm.oms.config.ApplicationProperties;
import com.sm.oms.domain.entity.Location;
import com.sm.oms.domain.entity.User;
import com.sm.oms.domain.entity.UserLocation;
import com.sm.oms.domain.entity.enums.UserRole;
import com.sm.oms.domain.entity.enums.UserStatus;
import com.sm.oms.domain.repository.LocationRepository;
import com.sm.oms.domain.repository.UserRepository;
import com.sm.oms.dto.mapper.UserMapper;
import com.sm.oms.dto.request.UserCreateRequest;
import com.sm.oms.dto.request.UserUpdateRequest;
import com.sm.oms.dto.response.PageResponse;
import com.sm.oms.dto.response.UserResponse;
import com.sm.oms.dto.response.UserStatsResponse;
import com.sm.oms.exception.ErrorCode;
import com.sm.oms.exception.custom.DuplicateResourceException;
import com.sm.oms.exception.custom.ResourceNotFoundException;
import com.sm.oms.exception.custom.UnauthorizedException;
import com.sm.oms.exception.custom.ValidationException;
import com.sm.oms.security.SecurityUtils;
import com.sm.oms.service.AdminResetTokenService;
import com.sm.oms.service.EmailService;
import com.sm.oms.service.UserService;
import com.sm.oms.util.Constants;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.CollectionUtils;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

	private final UserRepository userRepository;
	private final LocationRepository locationRepository;
	private final UserMapper userMapper;
	private final PasswordEncoder passwordEncoder;
	private final ApplicationProperties applicationProperties;
	private final AdminResetTokenService adminResetTokenService;
	private final EmailService emailService;

	private boolean isSystemAdmin(UUID userId) {
		return applicationProperties.getSecurity().getSystemAdminUUID().equals(userId);
	}

	@Override
	@Transactional(readOnly = true)
	@Cacheable(value = Constants.CACHE_USERS, key = "#search + '-' + #role + '-' + #status + '-' + #locationIds + '-' + #pageable.pageNumber")
	public PageResponse<UserResponse> getAllUsers(String search, UserRole role, UserStatus status, List<UUID> locationIds,
			Pageable pageable) {

		log.debug("Fetching users with filters - search: {}, role: {}, status: {}, locationId: {}", search, role,
				status, locationIds);

		Page<User> userPage = userRepository.findByFilters(search, role, status, locationIds, pageable);

		log.debug("Found {} users", userPage.getTotalElements());

		return userMapper.toPageResponse(userPage);
	}

	@Override
	@Transactional(readOnly = true)
	public UserResponse getUserById(UUID id) {
		log.debug("Fetching user by id: {}", id);

		User user = userRepository.findById(id).orElseThrow(
				() -> new ResourceNotFoundException(ErrorCode.USER_NOT_FOUND, "User not found with id: " + id));

		return userMapper.toResponse(user);
	}

	@Override
	@Transactional
	@CacheEvict(value = Constants.CACHE_USERS, allEntries = true)
	public UserResponse createUser(UserCreateRequest request) {
		log.info("Creating new user with email: {}", request.getEmail());

		// Check if email already exists
		if (userRepository.existsByEmailIgnoreCase(request.getEmail())) {
			throw new DuplicateResourceException(ErrorCode.EMAIL_ALREADY_IN_USE,
					"User with email " + request.getEmail() + " already exists");
		}

		// Validate primary location exists
		Location primaryLocation = locationRepository.findById(request.getPrimaryLocationId())
				.orElseThrow(() -> new ResourceNotFoundException(ErrorCode.USER_NOT_FOUND,
						"Primary location not found with id: " + request.getPrimaryLocationId()));

		// Validate permissions
		validatePermissions(request.getPermissions(), request.getRole());

		// Create user entity
		User user = userMapper.toEntity(request);
		user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
		user.setPrimaryLocation(primaryLocation);

		// Set default permissions if not provided
		if (request.getPermissions() == null || request.getPermissions().isEmpty()) {
			user.setPermissions(getDefaultPermissionsByRole(request.getRole()));
		}

		user.setLastPasswordChange(LocalDateTime.now());
		// Save user first to get ID
		User savedUser = userRepository.save(user);

		// Handle user locations (many-to-many)
		handleUserLocations(savedUser, request.getPrimaryLocationId(), request.getLocationIds());

		// Reload user to get all relationships
		savedUser = userRepository.findById(savedUser.getId()).orElseThrow();
		emailService.sendWelcomeEmail(user.getEmail(), user.getFullName());
		log.info("User created successfully with id: {}", savedUser.getId());

		return userMapper.toResponse(savedUser);
	}

	@Override
	@Transactional
	@CacheEvict(value = Constants.CACHE_USERS, allEntries = true)
	public UserResponse updateUser(UUID id, UserUpdateRequest request) {
		log.info("Updating user with id: {}", id);
		if (isSystemAdmin(id)) {
			throw new ValidationException(ErrorCode.INVALID_USER_DATA,
					Map.of("id", "Cannot modify system administrator account"));
		}
		User user = userRepository.findById(id).orElseThrow(
				() -> new ResourceNotFoundException(ErrorCode.USER_NOT_FOUND, "User not found with id: " + id));

		// Prevent user from modifying themselves in certain ways
		UUID currentUserId = SecurityUtils.getCurrentUserId().orElse(null);
		if (id.equals(currentUserId)) {
			if (request.getRole() != null && !request.getRole().equals(user.getRole())) {
				throw new ValidationException(ErrorCode.INVALID_USER_DATA,
						Map.of("role", "Cannot change your own role"));
			}
			if (request.getStatus() != null && request.getStatus() != UserStatus.ACTIVE) {
				throw new ValidationException(ErrorCode.INVALID_USER_DATA,
						Map.of("status", "Cannot disable your own account"));
			}
		}

		// Check if email is being changed and if it's already in use
		if (request.getEmail() != null && !request.getEmail().equalsIgnoreCase(user.getEmail())
				&& userRepository.existsByEmailIgnoreCase(request.getEmail())) {
			throw new DuplicateResourceException(ErrorCode.EMAIL_ALREADY_IN_USE,
					"Email " + request.getEmail() + " is already in use");
		}

		// Prevent modifying the last admin
		if (request.getRole() != null && user.getRole() == UserRole.ADMIN && request.getRole() != UserRole.ADMIN) {
			long adminCount = userRepository.countByRoleAndActiveStatus(UserRole.ADMIN);
			if (adminCount <= 1) {
				throw new ValidationException(ErrorCode.CANNOT_MODIFY_LAST_ADMIN,
						Map.of("role", "Cannot change role of the last admin"));
			}
		}

		// Update basic fields
		userMapper.updateEntityFromRequest(request, user);

		// Update primary location if provided
		if (request.getPrimaryLocationId() != null) {
			Location primaryLocation = locationRepository.findById(request.getPrimaryLocationId())
					.orElseThrow(() -> new ResourceNotFoundException(ErrorCode.USER_NOT_FOUND,
							"Primary location not found with id: " + request.getPrimaryLocationId()));
			user.setPrimaryLocation(primaryLocation);
		}

		// Update locations if provided
		if (request.getLocationIds() != null) {
			UUID primaryLocationId = request.getPrimaryLocationId() != null ? request.getPrimaryLocationId()
					: user.getPrimaryLocation().getId();
			handleUserLocations(user, primaryLocationId, request.getLocationIds());
		}

		User updatedUser = userRepository.save(user);

		log.info("User updated successfully with id: {}", updatedUser.getId());

		return userMapper.toResponse(updatedUser);
	}

	@Override
	@Transactional
	@CacheEvict(value = Constants.CACHE_USERS, allEntries = true)
	public void deleteUser(UUID id) {
		log.info("Deleting user with id: {}", id);
		if (isSystemAdmin(id)) {
			throw new ValidationException(ErrorCode.INVALID_USER_DATA,
					Map.of("id", "Cannot modify system administrator account"));
		}
		User user = userRepository.findById(id).orElseThrow(
				() -> new ResourceNotFoundException(ErrorCode.USER_NOT_FOUND, "User not found with id: " + id));

		// Prevent user from deleting themselves
		UUID currentUserId = SecurityUtils.getCurrentUserId().orElse(null);
		if (id.equals(currentUserId)) {
			throw new ValidationException(ErrorCode.CANNOT_DELETE_SELF, Map.of("id", "Cannot delete your own account"));
		}

		// Prevent deleting the last admin
		if (user.getRole() == UserRole.ADMIN) {
			long adminCount = userRepository.countByRoleAndActiveStatus(UserRole.ADMIN);
			if (adminCount <= 1) {
				throw new ValidationException(ErrorCode.CANNOT_MODIFY_LAST_ADMIN,
						Map.of("id", "Cannot delete the last admin"));
			}
		}

		// Soft delete
		user.softDelete();
		userRepository.save(user);

		log.info("User deleted successfully with id: {}", id);
	}

	@Override
	@Transactional
	@CacheEvict(value = Constants.CACHE_USERS, allEntries = true)
	public UserResponse toggleUserStatus(UUID id) {
		log.info("Toggling status for user with id: {}", id);
		if (isSystemAdmin(id)) {
			throw new ValidationException(ErrorCode.INVALID_USER_DATA,
					Map.of("id", "Cannot modify system administrator account"));
		}
		User user = userRepository.findById(id).orElseThrow(
				() -> new ResourceNotFoundException(ErrorCode.USER_NOT_FOUND, "User not found with id: " + id));

		// Prevent user from disabling themselves
		UUID currentUserId = SecurityUtils.getCurrentUserId().orElse(null);
		if (id.equals(currentUserId)) {
			throw new ValidationException(ErrorCode.CANNOT_DELETE_SELF,
					Map.of("status", "Cannot disable your own account"));
		}

		// Prevent disabling the last admin
		if (user.getRole() == UserRole.ADMIN && user.getStatus() == UserStatus.ACTIVE) {
			long activeAdminCount = userRepository.countByRoleAndActiveStatus(UserRole.ADMIN);
			if (activeAdminCount <= 1) {
				throw new ValidationException(ErrorCode.CANNOT_MODIFY_LAST_ADMIN,
						Map.of("status", "Cannot disable the last active admin"));
			}
		}

		// Toggle status
		user.setStatus(user.getStatus() == UserStatus.ACTIVE ? UserStatus.DISABLED : UserStatus.ACTIVE);
		User updatedUser = userRepository.save(user);

		log.info("User status toggled to {} for id: {}", updatedUser.getStatus(), id);

		return userMapper.toResponse(updatedUser);
	}

	@Override
	@Transactional(readOnly = true)
	public boolean checkEmailAvailability(String email, UUID excludeUserId) {
		if (excludeUserId != null) {
			return !userRepository.existsByEmailIgnoreCase(email) || userRepository.findByEmailIgnoreCase(email)
					.map(user -> user.getId().equals(excludeUserId)).orElse(false);
		}
		return !userRepository.existsByEmailIgnoreCase(email);
	}

	@Override
	@Transactional(readOnly = true)
	@Cacheable(value = Constants.CACHE_USER_STATS)
	public UserStatsResponse getUserStats() {
		log.debug("Fetching user statistics");

		LocalDateTime now = LocalDateTime.now();
		LocalDateTime fifteenMinutesAgo = now.minusMinutes(15);
		LocalDateTime oneDayAgo = now.minusDays(1);
		LocalDateTime thirtyDaysAgo = now.minusDays(30);
		LocalDateTime oneYearAgo = now.minusYears(1);

		long totalActive = userRepository.countActiveUsers();
		long adminCount = userRepository.countByRoleAndActiveStatus(UserRole.ADMIN);
		long operatorCount = userRepository.countByRoleAndActiveStatus(UserRole.OPERATOR);
		long viewerCount = userRepository.countByRoleAndActiveStatus(UserRole.VIEWER);
		long onlineNow = userRepository.countUsersLoggedInSince(fifteenMinutesAgo);
		long last24Hours = userRepository.countUsersLoggedInSince(oneDayAgo);
		long inactiveOver30Days = userRepository.countInactiveUsersSince(thirtyDaysAgo);
		long securityAlerts = userRepository.countUsersWithFailedAttempts();
		long lastYear = userRepository.countUsersLoggedInSince(oneYearAgo);

		UserStatsResponse.RoleBreakdown roleBreakdown = UserStatsResponse.RoleBreakdown.builder().admin(adminCount)
				.operator(operatorCount).viewer(viewerCount).build();
		// admin user di default non va preso in considerazione
		User systemAdmin = userRepository.findById(Constants.SYSTEM_ADMIN_ID).orElse(null);
		if (systemAdmin != null && systemAdmin.getRole() == UserRole.ADMIN
				&& systemAdmin.getStatus() == UserStatus.ACTIVE) {
			adminCount = Math.max(0, adminCount - 1);
			totalActive = Math.max(0, totalActive - 1);
		}
		return UserStatsResponse.builder().totalActive(totalActive).roleBreakdown(roleBreakdown).onlineNow(onlineNow).lastYear(lastYear)
				.last24Hours(last24Hours).inactiveOver30Days(inactiveOver30Days).securityAlerts(securityAlerts).build();
	}

	@Override
	@Transactional
	@CacheEvict(value = Constants.CACHE_USERS, allEntries = true)
	public void bulkUpdateUsers(List<UUID> userIds, UserUpdateRequest request) {
		log.info("Bulk updating {} users", userIds.size());

		UUID currentUserId = SecurityUtils.getCurrentUserId().orElse(null);

		for (UUID userId : userIds) {
			try {
				// Skip system admin
				if (isSystemAdmin(userId)) {
					log.warn("Skipping bulk update for system admin: {}", userId);
					continue;
				}
				// Skip current user to prevent self-modification issues
				if (userId.equals(currentUserId)) {
					log.warn("Skipping bulk update for current user: {}", userId);
					continue;
				}

				User user = userRepository.findById(userId).orElse(null);
				if (user != null) {
					userMapper.updateEntityFromRequest(request, user);
					userRepository.save(user);
				}
			} catch (Exception ex) {
				log.error("Failed to update user with id: {}", userId, ex);
			}
		}

		log.info("Bulk update completed");
	}

	@Override
	@Transactional
	@CacheEvict(value = Constants.CACHE_USERS, allEntries = true)
	public void bulkDeleteUsers(List<UUID> userIds) {
		log.info("Bulk deleting {} users", userIds.size());

		UUID currentUserId = SecurityUtils.getCurrentUserId().orElse(null);
		long activeAdminCount = userRepository.countByRoleAndActiveStatus(UserRole.ADMIN);

		for (UUID userId : userIds) {
			try {
				// Skip system admin
				if (isSystemAdmin(userId)) {
					log.warn("Skipping bulk delete for system admin: {}", userId);
					continue;
				}
				// Skip current user
				if (userId.equals(currentUserId)) {
					log.warn("Skipping bulk delete for current user: {}", userId);
					continue;
				}

				User user = userRepository.findById(userId).orElse(null);
				if (user != null) {
					// Prevent deleting admin if it's the last one
					if (user.getRole() == UserRole.ADMIN && activeAdminCount <= 1) {
						log.warn("Skipping delete for last admin: {}", userId);
						continue;
					}

					user.softDelete();
					userRepository.save(user);

					if (user.getRole() == UserRole.ADMIN) {
						activeAdminCount--;
					}
				}
			} catch (Exception ex) {
				log.error("Failed to delete user with id: {}", userId, ex);
			}
		}

		log.info("Bulk delete completed");
	}

	@Override
	@Transactional
	@CacheEvict(value = Constants.CACHE_USERS, allEntries = true)
	public Map<String, Object> adminResetPassword(UUID id) {
	    log.info("Admin initiating password reset for user with id: {}", id);

	    // Get current admin user
	    UUID currentAdminId = SecurityUtils.getCurrentUserId()
	            .orElseThrow(() -> new UnauthorizedException(
	                    ErrorCode.UNAUTHORIZED_ACCESS,
	                    "Admin authentication required"
	            ));

	    // Check rate limit
	    if (!adminResetTokenService.checkRateLimit(currentAdminId)) {
	        int remaining = adminResetTokenService.getRemainingResets(currentAdminId);
	        throw new ValidationException(
	                ErrorCode.RATE_LIMIT_EXCEEDED,
	                Map.of("message", "Admin reset rate limit exceeded. Try again in 1 hour.",
	                       "remainingResets", String.valueOf(remaining))
	        );
	    }

	    // Prevent resetting system admin
	    if (isSystemAdmin(id)) {
	        throw new ValidationException(
	                ErrorCode.INVALID_USER_DATA,
	                Map.of("id", "Cannot reset password for system administrator")
	        );
	    }

	    // Get target user
	    User user = userRepository.findById(id)
	            .orElseThrow(() -> new ResourceNotFoundException(
	                    ErrorCode.USER_NOT_FOUND,
	                    "User not found with id: " + id
	            ));

	    // Prevent admin from resetting their own password (use normal flow)
	    if (id.equals(currentAdminId)) {
	        throw new ValidationException(
	                ErrorCode.INVALID_USER_DATA,
	                Map.of("id", "Cannot use admin reset on your own account. Use forgot password flow.")
	        );
	    }

	    // Generate unique reset token (UUID)
	    String resetToken = UUID.randomUUID().toString();
	    
	    // Store token in Redis (24h validity)
	    adminResetTokenService.storeResetToken(resetToken, user.getId(), currentAdminId);

	    // Build reset URL
	    String resetUrl = applicationProperties.getSecurity()
	            .getAdminReset().getFrontendResetUrl() + "?token=" + resetToken;
	    log.info("resetUrl url for user with id: {} is {}", id, resetUrl);

	    // Send email to user
	    if (applicationProperties.getSecurity().getAdminReset().isNotificationEnabled()) {
	        try {
	            emailService.sendAdminResetPasswordEmail(
	                    user.getEmail(),
	                    user.getFullName(),
	                    resetUrl,
	                    applicationProperties.getSecurity().getAdminReset().getTokenValidityHours()
	            );
	            log.info("Admin reset password email sent to: {}", user.getEmail());
	        } catch (Exception ex) {
	            log.error("Failed to send admin reset email to: {}", user.getEmail(), ex);
	            throw new ValidationException(
	                    ErrorCode.INTERNAL_SERVER_ERROR,
	                    Map.of("email", "Failed to send reset email. Please try again.")
	            );
	        }
	    }

	    // Return response
	    int remainingResets = adminResetTokenService.getRemainingResets(currentAdminId);
	    
	    log.info("Admin {} reset password for user {} successfully", currentAdminId, id);

	    return Map.of(
	            "success", true,
	            "message", "Password reset email sent to " + user.getEmail(),
	            "userEmail", user.getEmail(),
	            "userName", user.getFullName(),
	            "expiresInHours", applicationProperties.getSecurity()
	                    .getAdminReset().getTokenValidityHours(),
	            "remainingResets", remainingResets,
	            "resetUrl", resetUrl  // For dev/testing purposes
	    );
	}

	@Override
	@Transactional
	@CacheEvict(value = Constants.CACHE_USERS, allEntries = true)
	public UserResponse unlockUserAccount(UUID id) {
	    log.info("Unlocking user account with id: {}", id);

	    // Prevent unlocking system admin
	    if (isSystemAdmin(id)) {
	        throw new ValidationException(
	                ErrorCode.INVALID_USER_DATA,
	                Map.of("id", "Cannot unlock system administrator account")
	        );
	    }

	    User user = userRepository.findById(id)
	            .orElseThrow(() -> new ResourceNotFoundException(
	                    ErrorCode.USER_NOT_FOUND,
	                    "User not found with id: " + id
	            ));

	    // Check if user is actually locked
	    boolean wasLocked = user.isLocked();
	    int failedAttempts = user.getFailedAttempts() != null ? user.getFailedAttempts() : 0;

	    // Reset failed attempts and unlock
	    user.resetFailedAttempts();

	    User savedUser = userRepository.save(user);

	    // Send notification email
	    if (wasLocked || failedAttempts > 0) {
	        try {
	            emailService.sendAccountUnlockedEmail(
	                    user.getEmail(),
	                    user.getFullName()
	            );
	            log.info("Account unlocked notification sent to: {}", user.getEmail());
	        } catch (Exception ex) {
	            log.error("Failed to send unlock notification to: {}", user.getEmail(), ex);
	            // Don't fail the unlock operation if email fails
	        }
	    }

	    log.info("User account unlocked successfully - id: {}, was locked: {}, failed attempts reset: {}", 
	             id, wasLocked, failedAttempts);

	    return userMapper.toResponse(savedUser);
	}

	@Override
	public boolean checkAdminResetRateLimit(UUID adminId) {
	    return adminResetTokenService.checkRateLimit(adminId);
	}
	// ============================================
	// PRIVATE HELPER METHODS
	// ============================================

// Sostituisci il metodo handleUserLocations in UserServiceImpl.java

	private void handleUserLocations(User user, UUID primaryLocationId, List<UUID> locationIds) {
		// Get existing locations for comparison
		Set<UUID> existingLocationIds = user.getUserLocations().stream().map(ul -> ul.getLocation().getId())
				.collect(Collectors.toSet());

		// Determine which locations to keep/add
		Set<UUID> newLocationIds = new HashSet<>();

		// Always include primary location
		newLocationIds.add(primaryLocationId);

		// Add additional locations if provided
		if (!CollectionUtils.isEmpty(locationIds)) {
			newLocationIds.addAll(locationIds);
		}

		// Remove locations that are no longer needed
		user.getUserLocations().removeIf(ul -> !newLocationIds.contains(ul.getLocation().getId()));

		// Add new locations that don't exist yet
		for (UUID locationId : newLocationIds) {
			if (!existingLocationIds.contains(locationId)) {
				Location location = locationRepository.findById(locationId)
						.orElseThrow(() -> new ResourceNotFoundException(ErrorCode.USER_NOT_FOUND,
								"Location not found with id: " + locationId));

				UserLocation userLocation = new UserLocation();
				userLocation.setUser(user);
				userLocation.setLocation(location);
				userLocation.setIsPrimary(locationId.equals(primaryLocationId));
				user.getUserLocations().add(userLocation);
			} else {
				// Update isPrimary flag for existing locations
				user.getUserLocations().stream().filter(ul -> ul.getLocation().getId().equals(locationId))
						.forEach(ul -> ul.setIsPrimary(locationId.equals(primaryLocationId)));
			}
		}
	}

	private void validatePermissions(Map<String, Map<String, Boolean>> permissions, UserRole role) {
		// Add custom validation logic for permissions if needed
		if (permissions == null) {
			return;
		}

		// Example: Ensure admins have all permissions
		if (role == UserRole.ADMIN) {
			// Admin should have all permissions enabled
			// Add validation logic here
		}
	}

	private Map<String, Map<String, Boolean>> getDefaultPermissionsByRole(UserRole role) {
		Map<String, Map<String, Boolean>> permissions = new HashMap<>();

		switch (role) {
		case ADMIN:
			permissions.put("users", createPermissionMap(true, true, true, true));
			permissions.put("orders", createPermissionMap(true, true, true, true));
			permissions.put("track_container", createPermissionMap(true, true, true, true));
			permissions.put("dashboard", createPermissionMap(true, true, true, true));
			permissions.put("clients", createPermissionMap(true, true, true, true));
			permissions.put("products", createPermissionMap(true, true, true, true));
			permissions.put("profile", createPermissionMap(true, true, true, true));
			permissions.put("bills", createPermissionMap(true, true, true, true));
			break;

		case OPERATOR:
			permissions.put("users", createPermissionMap(false, false, false, false));
			permissions.put("orders", createPermissionMap(true, true, true, false));
			permissions.put("track_container", createPermissionMap(true, true, true, false));
			permissions.put("dashboard", createPermissionMap(true, true, true, false));
			permissions.put("clients", createPermissionMap(true, true, true, false));
			permissions.put("products", createPermissionMap(true, false, true, false));
			permissions.put("profile", createPermissionMap(true, true, true, false));
			permissions.put("bills", createPermissionMap(true, true, true, false));
			break;

		case VIEWER:
			permissions.put("users", createPermissionMap(false, false, false, false));
			permissions.put("orders", createPermissionMap(true, false, false, false));
			permissions.put("track_container", createPermissionMap(true, false, false, false));
			permissions.put("dashboard", createPermissionMap(true, false, false, false));
			permissions.put("clients", createPermissionMap(true, false, false, false));
			permissions.put("products", createPermissionMap(true, false, false, false));
			permissions.put("profile", createPermissionMap(true, false, false, false));
			permissions.put("bills", createPermissionMap(true, false, false, false));
			break;
		}

		return permissions;
	}

	private Map<String, Boolean> createPermissionMap(boolean view, boolean create, boolean edit, boolean delete) {
		Map<String, Boolean> permissionMap = new HashMap<>();
		permissionMap.put("view", view);
		permissionMap.put("create", create);
		permissionMap.put("edit", edit);
		permissionMap.put("delete", delete);
		return permissionMap;
	}
}
