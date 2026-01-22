package com.sm.oms.security.permissions;

import lombok.RequiredArgsConstructor;
import org.springframework.security.access.PermissionEvaluator;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import java.io.Serializable;

@Component
@RequiredArgsConstructor
public class CustomPermissionEvaluator implements PermissionEvaluator {

    private final PermissionService permissionService;

    @Override
    public boolean hasPermission(Authentication authentication, Object targetDomainObject, Object permission) {
        if (authentication == null || permission == null) {
            return false;
        }

        String permissionStr = permission.toString();
        String[] parts = permissionStr.split("\\.");
        
        if (parts.length != 2) {
            return false;
        }

        String resource = parts[0];
        String action = parts[1];

        return permissionService.hasPermission(resource, action);
    }

    @Override
    public boolean hasPermission(Authentication authentication, Serializable targetId, 
                                String targetType, Object permission) {
        return hasPermission(authentication, null, permission);
    }
}