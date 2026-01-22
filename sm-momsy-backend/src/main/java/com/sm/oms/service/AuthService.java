// src/main/java/com/sm/oms/service/AuthService.java
package com.sm.oms.service;

import com.sm.oms.dto.request.LoginRequest;
import com.sm.oms.dto.response.AuthResponse;

public interface AuthService {
    
    AuthResponse login(LoginRequest request, String ipAddress);
    
    AuthResponse refreshToken(String refreshToken);
    
    void logout(String token);
    
    void validateToken(String token);
}