package com.sm.oms.controller;

import io.swagger.v3.oas.annotations.Hidden;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/v1/csrf")
@Hidden
@Tag(name = "CSRF", description = "CSRF token management")
public class CsrfController {

    @GetMapping("/token")
    @Operation(summary = "Get CSRF token", description = "Retrieve CSRF token for subsequent requests")
    public ResponseEntity<Map<String, String>> getCsrfToken(HttpServletRequest request) {
        CsrfToken csrf = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
        
        if (csrf != null) {
            log.debug("CSRF token requested: {}", csrf.getToken());
            return ResponseEntity.ok(Map.of(
                "token", csrf.getToken(),
                "headerName", csrf.getHeaderName(),
                "parameterName", csrf.getParameterName()
            ));
        }
        
        return ResponseEntity.ok(Map.of("message", "CSRF protection is disabled"));
    }
}