package com.sm.oms.audit;

import com.sm.oms.domain.entity.enums.AuditActionType;
import com.sm.oms.domain.entity.enums.AuditCriticality;
import com.sm.oms.domain.entity.enums.AuditResourceType;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface Auditable {
    
    /**
     * Action type for this operation
     */
    AuditActionType value();
    
    /**
     * Resource type (USERS, TRACK_CONTAINER, etc.)
     */
    AuditResourceType resourceType() default AuditResourceType.USERS;
    
    /**
     * Criticality level
     */
    AuditCriticality criticality() default AuditCriticality.MEDIUM;
    
    /**
     * Entity type being audited (e.g., "User", "TrackingContainer")
     */
    String entityType() default "";
    
    /**
     * SpEL expression to extract entity ID from method parameters
     * Example: "#id", "#request.id", "#result.id"
     */
    String entityIdParam() default "";
    
    /**
     * Template message with placeholders: {user}, {action}, {entity}, {details}
     * Example: "User {user} created new tracking {entity}"
     */
    String messageTemplate() default "";
    
    /**
     * SpEL expressions to extract additional details for message
     * Example: {"#request.trackingNumber", "#request.carrier.name"}
     */
    String[] detailsParams() default {};
    
    /**
     * Include old values (for UPDATE operations)
     */
    boolean includeOldValues() default true;
    
    /**
     * Include new values (for CREATE/UPDATE operations)
     */
    boolean includeNewValues() default true;
    
    /**
     * Skip audit if condition is true (SpEL expression)
     * Example: "#result == null" to skip if operation returned null
     */
    String skipIf() default "";
}