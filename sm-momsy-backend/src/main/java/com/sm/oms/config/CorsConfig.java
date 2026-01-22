package com.sm.oms.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

import java.util.Arrays;
import java.util.List;

@Slf4j
@Configuration
@ConditionalOnProperty(name = "app.deploy.cors-disable", havingValue = "false", matchIfMissing = true)
@RequiredArgsConstructor
public class CorsConfig {

    private final ApplicationProperties applicationProperties;

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        
        List<String> allowedOrigins = applicationProperties.getDeploy().getAllowedOrigins();
        log.info("CORS filter enabled for these origins: {}", allowedOrigins);
        
        // Set allowed origins from application properties
        configuration.setAllowedOrigins(allowedOrigins);
        
        // Set allowed methods
        configuration.setAllowedMethods(Arrays.asList(
            "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"
        ));
        
        // Set allowed headers
        configuration.setAllowedHeaders(Arrays.asList(
            "Origin",
            "Accept",
            "Content-Type",
            "Authorization",
            "X-Requested-With",
            "X-Refresh-Token",
            "Accept-Language",
            "Cache-Control"
        ));
        
        // Set exposed headers (custom headers that the client is allowed to access)
        configuration.setExposedHeaders(Arrays.asList(
            "Authorization",
            "X-Refresh-Token",
            "Content-Disposition",
            "Location",
            "X-Total-Count"
        ));
        
        // Allow credentials (cookies, authorization headers, etc.)
        configuration.setAllowCredentials(true);
        
        // Set max age for pre-flight requests (1 hour)
        configuration.setMaxAge(3600L);
        
        // Create the CORS configuration source and register the configuration
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        
        return source;
    }

    @Bean
    public CorsFilter corsFilter() {
        return new CorsFilter(corsConfigurationSource());
    }

    @Bean
    public FilterRegistrationBean<CorsFilter> corsFilterRegistrationBean() {
        FilterRegistrationBean<CorsFilter> bean = new FilterRegistrationBean<>(corsFilter());
        bean.setOrder(Ordered.HIGHEST_PRECEDENCE); // Ensure it runs first
        return bean;
    }
}