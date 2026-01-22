// src/main/java/com/sm/oms/service/PortService.java
package com.sm.oms.service;

import java.util.List;

import com.sm.oms.dto.response.PortResponse;

public interface PortService {
    
    /**
     * Get all ports
     */
    List<PortResponse> getAllPorts();
       
}