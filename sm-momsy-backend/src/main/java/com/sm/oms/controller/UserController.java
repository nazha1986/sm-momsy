package com.sm.oms.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.sm.oms.audit.Auditable;
import com.sm.oms.domain.entity.enums.AuditActionType;
import com.sm.oms.domain.entity.enums.AuditCriticality;
import com.sm.oms.domain.entity.enums.AuditResourceType;
import com.sm.oms.domain.entity.enums.UserRole;
import com.sm.oms.domain.entity.enums.UserStatus;
import com.sm.oms.dto.request.UserCreateRequest;
import com.sm.oms.dto.request.UserUpdateRequest;
import com.sm.oms.dto.response.PageResponse;
import com.sm.oms.dto.response.UserResponse;
import com.sm.oms.dto.response.UserStatsResponse;
import com.sm.oms.exception.ErrorResponse;
import com.sm.oms.security.permissions.HasPermission;
import com.sm.oms.service.UserService;
import com.sm.oms.util.Constants;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "User Management", description = "User CRUD operations and management (Admin only)")
public class UserController {

    private final UserService userService;

    // ============================================
    // READ OPERATIONS - NO AUDIT
    // ============================================

    @GetMapping
    @HasPermission(resource = "users", action = "view", roles = {"ADMIN", "OPERATOR"})
    @Operation(
        summary = "Get all users",
        description = "Retrieve a paginated list of users with optional filters"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Users retrieved successfully",
            content = @Content(schema = @Schema(implementation = PageResponse.class))
        ),
        @ApiResponse(
            responseCode = "403",
            description = "Access denied - Admin role required",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<PageResponse<UserResponse>> getAllUsers(
        @Parameter(description = "Search term for name or email")
        @RequestParam(name = "search", required = false) String search,
        @Parameter(description = "Filter by role")
        @RequestParam(name = "role", required = false) UserRole role,
        @Parameter(description = "Filter by status")
        @RequestParam(name = "status", required = false) UserStatus status,
        @Parameter(description = "Filter by locations ID")
        @RequestParam(name = "locationIds", required = false) List<UUID> locationIds,
        @Parameter(description = "Page number (0-indexed)")
        @RequestParam(name = "page", defaultValue = "0") int page,
        @Parameter(description = "Page size")
        @RequestParam(name = "size", defaultValue = "20") int size,
        @Parameter(description = "Sort field")
        @RequestParam(name = "sortBy", defaultValue = "createdAt") String sortBy,
        @Parameter(description = "Sort direction (ASC or DESC)")
        @RequestParam(name = "sortDirection", defaultValue = "DESC") String sortDirection
    ) {
        size = Math.min(size, Constants.MAX_PAGE_SIZE);
        Sort.Direction direction = sortDirection.equalsIgnoreCase("ASC") 
            ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));

        log.info("Fetching users - page: {}, size: {}, sort: {} {}, search: {}, role: {}, status: {}",
            page, size, sortBy, sortDirection, search, role, status);

        PageResponse<UserResponse> response = userService.getAllUsers(
            search, role, status, locationIds, pageable
        );

        log.info("Retrieved {} users out of {} total", 
            response.getContent().size(), response.getTotalElements());
        
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    @HasPermission(resource = "users", action = "view")
    @Operation(
        summary = "Get user by ID",
        description = "Retrieve detailed information about a specific user"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "User retrieved successfully",
            content = @Content(schema = @Schema(implementation = UserResponse.class))
        ),
        @ApiResponse(
            responseCode = "404",
            description = "User not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<UserResponse> getUserById(
        @Parameter(description = "User ID", required = true)
        @PathVariable UUID id
    ) {
        log.info("Fetching user by id: {}", id);
        UserResponse response = userService.getUserById(id);
        log.info("User retrieved: {} {}", response.getFirstName(), response.getLastName());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/stats")
    @HasPermission(resource = "users", action = "view")
    @Operation(
        summary = "Get user statistics",
        description = "Retrieve aggregated statistics about users"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Statistics retrieved successfully",
            content = @Content(schema = @Schema(implementation = UserStatsResponse.class))
        )
    })
    public ResponseEntity<UserStatsResponse> getUserStats() {
        log.info("Fetching user statistics");
        UserStatsResponse response = userService.getUserStats();
        log.info("User statistics retrieved - Total Active: {}, Online Now: {}",
            response.getTotalActive(), response.getOnlineNow());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/check-email")
    @HasPermission(resource = "users", action = "view")
    @Operation(
        summary = "Check email availability",
        description = "Check if an email address is available for use"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Email availability checked")
    })
    public ResponseEntity<Map<String, Boolean>> checkEmailAvailability(
        @Parameter(description = "Email to check", required = true)
        @RequestParam(name = "email") String email,
        @Parameter(description = "User ID to exclude from check (for updates)")
        @RequestParam(name = "excludeUserId", required = false) UUID excludeUserId
    ) {
        log.debug("Checking email availability: {}", email);
        boolean available = userService.checkEmailAvailability(email, excludeUserId);
        log.debug("Email {} is {}", email, available ? "available" : "not available");
        return ResponseEntity.ok(Map.of("available", available));
    }

    // ============================================
    // CREATE OPERATIONS - WITH AUDIT
    // ============================================

    @PostMapping
    @HasPermission(resource = "users", action = "create")
    @Auditable(
    	    value = AuditActionType.CREATE,
    	    resourceType = AuditResourceType.USERS,
    	    criticality = AuditCriticality.HIGH,
    	    entityType = "User",
    	    entityIdParam = "#result.body?.id",
    	    messageTemplate = "User {user} created new user account for {details}",
    	    detailsParams = {"#result.body?.email", "#result.body?.role"},
    	    includeNewValues = true
    	)
    @Operation(
        summary = "Create new user",
        description = "Create a new user account with specified details"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "201",
            description = "User created successfully",
            content = @Content(schema = @Schema(implementation = UserResponse.class))
        ),
        @ApiResponse(
            responseCode = "400",
            description = "Validation error",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        ),
        @ApiResponse(
            responseCode = "409",
            description = "Email already exists",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<UserResponse> createUser(
        @Valid @RequestBody UserCreateRequest request
    ) {
        log.info("Creating new user - email: {}, role: {}", request.getEmail(), request.getRole());
        UserResponse response = userService.createUser(request);
        log.info("User created successfully - id: {}, email: {}", response.getId(), response.getEmail());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // ============================================
    // UPDATE OPERATIONS - WITH AUDIT
    // ============================================

    @PutMapping("/{id}")
    @HasPermission(resource = "users", action = "edit")
    @Auditable(
        value = AuditActionType.UPDATE,
        resourceType = AuditResourceType.USERS,
        criticality = AuditCriticality.HIGH,
        entityType = "User",
        entityIdParam = "#id",
        messageTemplate = "User {user} updated user account {entityId}",
        includeOldValues = true,
        includeNewValues = true
    )
    @Operation(
        summary = "Update user",
        description = "Update an existing user's information"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "User updated successfully",
            content = @Content(schema = @Schema(implementation = UserResponse.class))
        ),
        @ApiResponse(
            responseCode = "404",
            description = "User not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        ),
        @ApiResponse(
            responseCode = "409",
            description = "Email already in use",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<UserResponse> updateUser(
        @Parameter(description = "User ID", required = true)
        @PathVariable UUID id,
        @Valid @RequestBody UserUpdateRequest request
    ) {
        log.info("Updating user - id: {}", id);
        UserResponse response = userService.updateUser(id, request);
        log.info("User updated successfully - id: {}", id);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{id}/toggle-status")
    @HasPermission(resource = "users", action = "edit")
    @Auditable(
        value = AuditActionType.STATUS_CHANGE,
        resourceType = AuditResourceType.USERS,
        criticality = AuditCriticality.HIGH,
        entityType = "User",
        entityIdParam = "#id",
        messageTemplate = "User {user} toggled status for user {entityId}",
        includeOldValues = true,
        includeNewValues = true
    )
    @Operation(
        summary = "Toggle user status",
        description = "Toggle user status between ACTIVE and DISABLED"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "User status toggled successfully",
            content = @Content(schema = @Schema(implementation = UserResponse.class))
        ),
        @ApiResponse(
            responseCode = "404",
            description = "User not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<UserResponse> toggleUserStatus(
        @Parameter(description = "User ID", required = true)
        @PathVariable UUID id
    ) {
        log.info("Toggling status for user - id: {}", id);
        UserResponse response = userService.toggleUserStatus(id);
        log.info("User status toggled to {} - id: {}", response.getStatus(), id);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{id}/change-role")
    @HasPermission(resource = "users", action = "edit")
    @Auditable(
        value = AuditActionType.ROLE_CHANGE,
        resourceType = AuditResourceType.USERS,
        criticality = AuditCriticality.CRITICAL,
        entityType = "User",
        entityIdParam = "#id",
        messageTemplate = "User {user} changed role for user {entityId} to {details}",
        detailsParams = {"#newRole"},
        includeOldValues = true,
        includeNewValues = true
    )
    @Operation(
        summary = "Change user role",
        description = "Change the role of a specific user"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "User role changed successfully"),
        @ApiResponse(responseCode = "404", description = "User not found"),
        @ApiResponse(responseCode = "400", description = "Cannot change role of last admin")
    })
    public ResponseEntity<UserResponse> changeUserRole(
        @Parameter(description = "User ID", required = true)
        @PathVariable UUID id,
        @Parameter(description = "New role", required = true)
        @RequestParam(name = "newRole") UserRole newRole
    ) {
        log.info("Changing role for user {} to {}", id, newRole);
        UserUpdateRequest request = UserUpdateRequest.builder()
            .role(newRole)
            .build();
        UserResponse response = userService.updateUser(id, request);
        log.info("User role changed successfully - id: {}, new role: {}", id, newRole);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{id}/update-permissions")
    @HasPermission(resource = "users", action = "edit")
    @Auditable(
        value = AuditActionType.PERMISSION_CHANGE,
        resourceType = AuditResourceType.USERS,
        criticality = AuditCriticality.HIGH,
        entityType = "User",
        entityIdParam = "#id",
        messageTemplate = "User {user} updated permissions for user {entityId}",
        includeOldValues = true,
        includeNewValues = true
    )
    @Operation(
        summary = "Update user permissions",
        description = "Update granular permissions for a specific user"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Permissions updated successfully"),
        @ApiResponse(responseCode = "404", description = "User not found")
    })
    public ResponseEntity<UserResponse> updateUserPermissions(
        @Parameter(description = "User ID", required = true)
        @PathVariable UUID id,
        @Parameter(description = "New permissions", required = true)
        @RequestBody Map<String, Map<String, Boolean>> permissions
    ) {
        log.info("Updating permissions for user {}", id);
        UserUpdateRequest request = UserUpdateRequest.builder()
            .permissions(permissions)
            .build();
        UserResponse response = userService.updateUser(id, request);
        log.info("User permissions updated successfully - id: {}", id);
        return ResponseEntity.ok(response);
    }

    // ============================================
    // DELETE OPERATIONS - WITH AUDIT
    // ============================================

    @DeleteMapping("/{id}")
    @HasPermission(resource = "users", action = "delete")
    @Auditable(
        value = AuditActionType.DELETE,
        resourceType = AuditResourceType.USERS,
        criticality = AuditCriticality.CRITICAL,
        entityType = "User",
        entityIdParam = "#id",
        messageTemplate = "User {user} deleted user account {entityId}",
        includeOldValues = true
    )
    @Operation(
        summary = "Delete user",
        description = "Soft delete a user (cannot delete yourself or last admin)"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "User deleted successfully"),
        @ApiResponse(
            responseCode = "404",
            description = "User not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        ),
        @ApiResponse(
            responseCode = "400",
            description = "Cannot delete yourself or last admin",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<Void> deleteUser(
        @Parameter(description = "User ID", required = true)
        @PathVariable UUID id
    ) {
        log.info("Deleting user - id: {}", id);
        userService.deleteUser(id);
        log.info("User deleted successfully - id: {}", id);
        return ResponseEntity.noContent().build();
    }

    // ============================================
    // BULK OPERATIONS - WITH AUDIT
    // ============================================

    @PatchMapping("/bulk-update")
    @HasPermission(resource = "users", action = "edit")
    @Auditable(
        value = AuditActionType.BULK_UPDATE,
        resourceType = AuditResourceType.USERS,
        criticality = AuditCriticality.HIGH,
        entityType = "User",
        messageTemplate = "User {user} performed bulk update on {details} users",
        detailsParams = {"#userIds.size()"}
    )
    @Operation(
        summary = "Bulk update users",
        description = "Update multiple users at once"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Users updated successfully")
    })
    public ResponseEntity<Map<String, Object>> bulkUpdateUsers(
        @Parameter(description = "List of user IDs to update", required = true)
        @RequestParam(name = "userIds") List<UUID> userIds,
        @Valid @RequestBody UserUpdateRequest request
    ) {
        log.info("Bulk updating {} users", userIds.size());
        userService.bulkUpdateUsers(userIds, request);
        log.info("Bulk update completed for {} users", userIds.size());
        return ResponseEntity.ok(Map.of(
            "message", "Users updated successfully",
            "count", userIds.size(),
            "userIds", userIds
        ));
    }

    @DeleteMapping("/bulk-delete")
    @HasPermission(resource = "users", action = "delete")
    @Auditable(
        value = AuditActionType.BULK_DELETE,
        resourceType = AuditResourceType.USERS,
        criticality = AuditCriticality.CRITICAL,
        entityType = "User",
        messageTemplate = "User {user} performed bulk delete on {details} users",
        detailsParams = {"#userIds.size()"}
    )
    @Operation(
        summary = "Bulk delete users",
        description = "Delete multiple users at once"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Users deleted successfully")
    })
    public ResponseEntity<Map<String, Object>> bulkDeleteUsers(
        @Parameter(description = "List of user IDs to delete", required = true)
        @RequestParam(name = "userIds") List<UUID> userIds
    ) {
        log.info("Bulk deleting {} users", userIds.size());
        userService.bulkDeleteUsers(userIds);
        log.info("Bulk delete completed for {} users", userIds.size());
        return ResponseEntity.ok(Map.of(
            "message", "Users deleted successfully",
            "count", userIds.size(),
            "userIds", userIds
        ));
    }

    // ============================================
    // SECURITY OPERATIONS - WITH AUDIT
    // ============================================

    @PostMapping("/{id}/reset-password")
    @HasPermission(resource = "users", action = "edit")
    @Auditable(
        value = AuditActionType.PASSWORD_RESET,
        resourceType = AuditResourceType.USERS,
        criticality = AuditCriticality.CRITICAL,
        entityType = "User",
        entityIdParam = "#id",
        messageTemplate = "Admin {user} initiated password reset for user {entityId}"
    )
    @Operation(
        summary = "Admin reset user password",
        description = "Send password reset link to user's email (valid 24 hours). Rate limited to 10 resets per hour per admin."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Password reset email sent successfully"),
        @ApiResponse(
            responseCode = "404",
            description = "User not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        ),
        @ApiResponse(
            responseCode = "429",
            description = "Rate limit exceeded",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        ),
        @ApiResponse(
            responseCode = "400",
            description = "Cannot reset system admin or own account",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<Map<String, Object>> resetUserPassword(
        @Parameter(description = "User ID", required = true)
        @PathVariable UUID id
    ) {
        log.info("Admin initiating password reset for user - id: {}", id);
        Map<String, Object> response = userService.adminResetPassword(id);
        log.info("Password reset initiated successfully - id: {}", id);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/unlock")
    @HasPermission(resource = "users", action = "edit")
    @Auditable(
        value = AuditActionType.ACCOUNT_UNLOCKED,
        resourceType = AuditResourceType.USERS,
        criticality = AuditCriticality.HIGH,
        entityType = "User",
        entityIdParam = "#id",
        messageTemplate = "Admin {user} unlocked user account {entityId}"
    )
    @Operation(
        summary = "Unlock user account",
        description = "Reset failed login attempts and remove account lock. Useful when user is locked out."
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "User account unlocked successfully",
            content = @Content(schema = @Schema(implementation = UserResponse.class))
        ),
        @ApiResponse(
            responseCode = "404",
            description = "User not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        ),
        @ApiResponse(
            responseCode = "400",
            description = "Cannot unlock system admin",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<UserResponse> unlockUserAccount(
        @Parameter(description = "User ID", required = true)
        @PathVariable UUID id
    ) {
        log.info("Unlocking user account - id: {}", id);
        UserResponse response = userService.unlockUserAccount(id);
        log.info("User account unlocked successfully - id: {}", id);
        return ResponseEntity.ok(response);
    }
}