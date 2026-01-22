package com.sm.oms.security.permissions;

import com.sm.oms.domain.entity.User;
import com.sm.oms.domain.entity.enums.UserRole;
import com.sm.oms.domain.repository.UserRepository;
import com.sm.oms.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PermissionService {

    private final UserRepository userRepository;

    /**
     * Check if current user has permission for resource and action
     */
    public boolean hasPermission(String resource, String action) {
        return SecurityUtils.getCurrentUserId()
            .map(userId -> hasPermission(userId, resource, action))
            .orElse(false);
    }

    /**
     * Check if specific user has permission for resource and action
     */
    @Cacheable(value = "user_permissions", key = "#userId + '-' + #resource + '-' + #action")
    public boolean hasPermission(UUID userId, String resource, String action) {
        User user = userRepository.findById(userId).orElse(null);
        
        if (user == null || !user.isActive()) {
            return false;
        }

        // Admins have all permissions
        if (user.getRole() == UserRole.ADMIN) {
            return true;
        }

        // Check permissions map
        Map<String, Map<String, Boolean>> permissions = user.getPermissions();
        if (permissions == null || !permissions.containsKey(resource)) {
            return false;
        }

        Map<String, Boolean> resourcePermissions = permissions.get(resource);
        return resourcePermissions != null && 
               resourcePermissions.getOrDefault(action, false);
    }

    /**
     * Check if current user has any of the specified roles
     */
    public boolean hasAnyRole(String... roles) {
        for (String role : roles) {
            if (SecurityUtils.hasRole(role)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Check if current user has all of the specified roles
     */
    public boolean hasAllRoles(String... roles) {
        for (String role : roles) {
            if (!SecurityUtils.hasRole(role)) {
                return false;
            }
        }
        return true;
    }

    /**
     * Combined check: role AND permission
     */
    public boolean hasRoleAndPermission(String resource, String action, String... roles) {
        return hasAnyRole(roles) && hasPermission(resource, action);
    }
}