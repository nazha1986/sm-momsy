package com.sm.oms.security.permissions;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Component;

@Slf4j
@Aspect
@Component
@RequiredArgsConstructor
public class PermissionAspect {

    private final PermissionService permissionService;

    @Around("@annotation(hasPermission)")
    public Object checkPermission(ProceedingJoinPoint joinPoint, HasPermission hasPermission) throws Throwable {
        
        String resource = hasPermission.resource();
        String action = hasPermission.action();
        String[] roles = hasPermission.roles();

        log.debug("Checking permission - Resource: {}, Action: {}", resource, action);

        // Check role if specified
        if (roles.length > 0 && !permissionService.hasAnyRole(roles)) {
            log.warn("Access denied - User doesn't have required role");
            throw new AccessDeniedException(
                "Access denied. Required role: " + String.join(" or ", roles)
            );
        }

        // Check permission
        if (!permissionService.hasPermission(resource, action)) {
            log.warn("Access denied - User doesn't have permission for {}.{}", resource, action);
            throw new AccessDeniedException(
                String.format("Access denied. Required permission: %s.%s", resource, action)
            );
        }

        log.debug("Permission check passed for {}.{}", resource, action);
        return joinPoint.proceed();
    }

    @Around("@within(hasPermission)")
    public Object checkClassPermission(ProceedingJoinPoint joinPoint, HasPermission hasPermission) throws Throwable {
        return checkPermission(joinPoint, hasPermission);
    }
}