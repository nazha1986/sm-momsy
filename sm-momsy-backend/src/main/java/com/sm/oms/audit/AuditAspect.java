package com.sm.oms.audit;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.expression.ExpressionParser;
import org.springframework.expression.spel.standard.SpelExpressionParser;
import org.springframework.expression.spel.support.StandardEvaluationContext;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.sm.oms.config.ApplicationProperties;
import com.sm.oms.domain.entity.AuditLog;
import com.sm.oms.domain.entity.Location;
import com.sm.oms.domain.entity.User;
import com.sm.oms.domain.entity.enums.AuditCriticality;
import com.sm.oms.domain.repository.AuditLogRepository;
import com.sm.oms.security.SecurityUtils;
import jakarta.persistence.EntityManager;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Aspect
@Component
@RequiredArgsConstructor
public class AuditAspect {

    private final AuditLogRepository auditLogRepository;
    private final ApplicationProperties applicationProperties;
    private final ObjectMapper objectMapper;
    private final EntityManager entityManager;
    private final ExpressionParser parser = new SpelExpressionParser();

    @Around("@annotation(auditable)")
    public Object auditMethod(ProceedingJoinPoint joinPoint, Auditable auditable) throws Throwable {
        if (!applicationProperties.getAudit().isEnabled()) {
            return joinPoint.proceed();
        }

        Object result = null;
        Object oldEntity = null;
        Exception thrownException = null;

        try {
            // Get old values if needed (for UPDATE/DELETE operations)
            if (auditable.includeOldValues() && !auditable.entityIdParam().isEmpty()) {
                UUID entityId = extractEntityId(joinPoint, auditable, null);
                if (entityId != null) {
                    oldEntity = fetchOldEntity(auditable.entityType(), entityId);
                }
            }

            // Proceed with the actual method execution
            result = joinPoint.proceed();

            // Check skip condition
            if (shouldSkipAudit(joinPoint, auditable, result)) {
                log.debug("Skipping audit due to skipIf condition");
                return result;
            }

            // Create audit log after successful execution
            if (applicationProperties.getAudit().isAsync()) {
                createAuditLogAsync(joinPoint, auditable, result, oldEntity, null);
            } else {
                createAuditLog(joinPoint, auditable, result, oldEntity, null);
            }

            return result;
        } catch (Exception ex) {
            thrownException = ex;
            
            // Log failures for critical operations
            if (auditable.criticality() == AuditCriticality.CRITICAL) {
                createAuditLog(joinPoint, auditable, null, oldEntity, ex);
            }
            
            throw ex;
        }
    }

    @Async
    public void createAuditLogAsync(ProceedingJoinPoint joinPoint, Auditable auditable,
                                     Object result, Object oldEntity, Exception exception) {
        createAuditLog(joinPoint, auditable, result, oldEntity, exception);
    }

    private void createAuditLog(ProceedingJoinPoint joinPoint, Auditable auditable,
                                Object result, Object oldEntity, Exception exception) {
        try {
            AuditLog auditLog = new AuditLog();

            // Set action type
            auditLog.setAction(auditable.value());

            // Set criticality
            auditLog.setCriticality(auditable.criticality());

            // Set resource type
            auditLog.setResourceType(auditable.resourceType());

            // Set entity type
            String entityType = auditable.entityType();
            if (entityType.isEmpty()) {
                entityType = extractEntityTypeFromMethod(joinPoint);
            }
            auditLog.setEntityType(entityType);

            // Set entity ID
            UUID entityId = extractEntityId(joinPoint, auditable, result);
            auditLog.setEntityId(entityId);

            // Set user (from SecurityContext)
            SecurityUtils.getCurrentUserId().ifPresent(userId -> {
                User user = new User();
                user.setId(userId);
                auditLog.setUser(user);
            });

            // Set location (from user's primary location if available)
            SecurityUtils.getCurrentUser().ifPresent(user -> {
                if (user.getPrimaryLocation() != null) {
                    Location location = new Location();
                    location.setId(user.getPrimaryLocation().getId());
                    auditLog.setLocation(location);
                }
            });

            // Set old values
            if (applicationProperties.getAudit().isIncludeOldValues() && oldEntity != null) {
                auditLog.setOldValues(convertToMap(oldEntity));
            }

            // Set new values
            if (applicationProperties.getAudit().isIncludeNewValues() && result != null) {
                auditLog.setNewValues(convertToMap(result));
            }

            // Generate changes summary
            if (oldEntity != null && result != null) {
                auditLog.setChangesSummary(generateChangesSummary(oldEntity, result));
            }

            // Generate human-readable message
            String message = generateMessage(joinPoint, auditable, result, entityId);
            auditLog.setMessage(message);

            // Set request details
            if (applicationProperties.getAudit().isIncludeRequestDetails()) {
                setRequestDetails(auditLog);
            }

            // Save audit log
            auditLogRepository.save(auditLog);

            log.debug("Audit log created: {} - {}", auditable.value(), message);
        } catch (Exception ex) {
            log.error("Failed to create audit log", ex);
        }
    }

    /**
     * ✅ Fetch old entity from database before update/delete
     */
    private Object fetchOldEntity(String entityType, UUID entityId) {
        try {
            String packageName = "com.sm.oms.domain.entity.";
            Class<?> entityClass = Class.forName(packageName + entityType);
            return entityManager.find(entityClass, entityId);
        } catch (Exception ex) {
            log.warn("Failed to fetch old entity: {} with id: {}", entityType, entityId, ex);
            return null;
        }
    }

    /**
     * ✅ Generate human-readable message from template
     */
    private String generateMessage(ProceedingJoinPoint joinPoint, Auditable auditable,
                                   Object result, UUID entityId) {
        String template = auditable.messageTemplate();
        
        if (!StringUtils.hasText(template)) {
            // Default message if no template provided
            return String.format("%s operation on %s", 
                auditable.value().name(), 
                auditable.entityType());
        }

        // Extract user name
        String userName = SecurityUtils.getCurrentUser()
            .map(u -> u.getFirstName() + " " + u.getLastName())
            .orElse("System");

        // Extract details from parameters
        StandardEvaluationContext context = createEvaluationContext(joinPoint, result);
        List<String> details = new ArrayList<>();
        for (String detailParam : auditable.detailsParams()) {
            try {
                Object value = parser.parseExpression(detailParam).getValue(context);
                if (value != null) {
                    details.add(value.toString());
                }
            } catch (Exception ex) {
                log.debug("Could not extract detail: {}", detailParam);
            }
        }

        // Replace placeholders
        String message = template
            .replace("{user}", userName)
            .replace("{action}", auditable.value().name().toLowerCase())
            .replace("{entity}", auditable.entityType())
            .replace("{entityId}", entityId != null ? entityId.toString() : "")
            .replace("{details}", String.join(", ", details));

        return message;
    }

    private boolean shouldSkipAudit(ProceedingJoinPoint joinPoint, Auditable auditable, Object result) {
        String skipCondition = auditable.skipIf();
        if (!StringUtils.hasText(skipCondition)) {
            return false;
        }

        try {
            StandardEvaluationContext context = createEvaluationContext(joinPoint, result);
            Boolean shouldSkip = parser.parseExpression(skipCondition).getValue(context, Boolean.class);
            return Boolean.TRUE.equals(shouldSkip);
        } catch (Exception ex) {
            log.warn("Failed to evaluate skipIf condition: {}", skipCondition, ex);
            return false;
        }
    }

    private UUID extractEntityId(ProceedingJoinPoint joinPoint, Auditable auditable, Object result) {
        if (auditable.entityIdParam().isEmpty()) {
            return null;
        }

        StandardEvaluationContext context = createEvaluationContext(joinPoint, result);
        
        try {
            Object value = parser.parseExpression(auditable.entityIdParam()).getValue(context);
            
            // ✅ GESTIONE NULL: Se l'espressione ritorna null, ritorna null
            if (value == null) {
                log.debug("Entity ID expression returned null: {}", auditable.entityIdParam());
                return null;
            }
            
            // ✅ Gestisci ResponseEntity
            if (value instanceof org.springframework.http.ResponseEntity<?>) {
                Object body = ((org.springframework.http.ResponseEntity<?>) value).getBody();
                if (body != null) {
                    // Ri-estrai l'ID dal body
                    try {
                        context.setVariable("result", body);
                        value = parser.parseExpression(
                            auditable.entityIdParam().replace("#result.body.", "#result.")
                        ).getValue(context);
                        
                        if (value == null) {
                            log.debug("Entity ID from ResponseEntity body is null");
                            return null;
                        }
                    } catch (Exception ignored) {
                        log.debug("Failed to extract entity ID from ResponseEntity body");
                        return null;
                    }
                } else {
                    log.debug("ResponseEntity body is null");
                    return null;
                }
            }
            
            if (value instanceof UUID) {
                return (UUID) value;
            } else if (value != null) {
                return UUID.fromString(value.toString());
            }
            
            return null;
            
        } catch (org.springframework.expression.spel.SpelEvaluationException ex) {
            // ✅ GESTIONE ERRORE SPEL: Logga warning ma non bloccare l'audit
            log.debug("Could not evaluate entity ID expression '{}': {}", 
                auditable.entityIdParam(), ex.getMessage());
            return null;
        } catch (Exception ex) {
            log.warn("Failed to extract entity ID from expression: {}", 
                auditable.entityIdParam(), ex);
            return null;
        }
    }
    private String extractEntityTypeFromMethod(ProceedingJoinPoint joinPoint) {
        String methodName = joinPoint.getSignature().getName();
        
        // Extract from method name (e.g., createUser -> User, updateOrder -> Order)
        if (methodName.startsWith("create") || methodName.startsWith("update") || 
            methodName.startsWith("delete")) {
            return methodName.substring(6); // Remove "create"/"update"/"delete"
        }
        
        return "Unknown";
    }

    private StandardEvaluationContext createEvaluationContext(ProceedingJoinPoint joinPoint, Object result) {
        StandardEvaluationContext context = new StandardEvaluationContext();

        // Add method parameters
        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        String[] parameterNames = signature.getParameterNames();
        Object[] args = joinPoint.getArgs();

        for (int i = 0; i < parameterNames.length; i++) {
            context.setVariable(parameterNames[i], args[i]);
        }

        // Add result
        if (result != null) {
            context.setVariable("result", result);
        }

        return context;
    }

    private Map<String, Object> convertToMap(Object object) {
        try {
            return objectMapper.convertValue(object, new TypeReference<Map<String, Object>>() {});
        } catch (Exception ex) {
            log.warn("Failed to convert object to map", ex);
            return new HashMap<>();
        }
    }

    private String generateChangesSummary(Object oldEntity, Object newEntity) {
        StringBuilder summary = new StringBuilder();
        try {
            Map<String, Object> oldMap = convertToMap(oldEntity);
            Map<String, Object> newMap = convertToMap(newEntity);

            for (String key : newMap.keySet()) {
                Object oldValue = oldMap.get(key);
                Object newValue = newMap.get(key);

                if (oldValue != null && newValue != null && !oldValue.equals(newValue)) {
                    summary.append(key).append(": ")
                           .append(oldValue).append(" → ")
                           .append(newValue).append("; ");
                }
            }
        } catch (Exception ex) {
            log.warn("Failed to generate changes summary", ex);
        }
        return summary.toString();
    }

    private void setRequestDetails(AuditLog auditLog) {
        try {
            ServletRequestAttributes attributes = 
                (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            
            if (attributes != null) {
                HttpServletRequest request = attributes.getRequest();
                auditLog.setIpAddress(getClientIpAddress(request));
                auditLog.setUserAgent(request.getHeader("User-Agent"));
                auditLog.setRequestUrl(request.getRequestURI());
                auditLog.setRequestMethod(request.getMethod());
            }
        } catch (Exception ex) {
            log.warn("Failed to set request details", ex);
        }
    }

    private String getClientIpAddress(HttpServletRequest request) {
        String xForwardedFor = request.getHeader("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
            return xForwardedFor.split(",")[0].trim();
        }

        String xRealIp = request.getHeader("X-Real-IP");
        if (xRealIp != null && !xRealIp.isEmpty()) {
            return xRealIp;
        }

        return request.getRemoteAddr();
    }
}