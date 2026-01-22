package com.sm.oms.security.permissions;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

@Target({ElementType.METHOD, ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
public @interface HasPermission {
    
    /**
     * Resource name (e.g., "users", "orders", "products")
     */
    String resource();
    
    /**
     * Action (e.g., "view", "create", "edit", "delete")
     */
    String action();
    
    /**
     * Optional: Combined with role check
     */
    String[] roles() default {};
}