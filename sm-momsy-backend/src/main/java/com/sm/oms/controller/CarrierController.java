// src/main/java/com/sm/oms/controller/CarrierController.java
package com.sm.oms.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.sm.oms.domain.entity.Carrier;
import com.sm.oms.domain.repository.CarrierRepository;
import com.sm.oms.dto.mapper.CarrierMapper;
import com.sm.oms.dto.response.CarrierResponse;
import com.sm.oms.security.permissions.HasPermission;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/v1/carriers")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'VIEWER')")
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Carriers", description = "Carrier management")
public class CarrierController {

    private final CarrierRepository carrierRepository;
    private final CarrierMapper carrierMapper;

    @GetMapping
    @HasPermission(resource = "track_container", action = "view")
    @Operation(summary = "Get all carriers", description = "Retrieve all available carriers")
    public ResponseEntity<List<CarrierResponse>> getAllCarriers() {
        log.debug("Fetching all carriers");
        List<Carrier> carriers = carrierRepository.findAll();
        List<CarrierResponse> response = carrierMapper.toResponseList(carriers);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/active")
    @HasPermission(resource = "track_container", action = "view")
    @Operation(summary = "Get active carriers", description = "Retrieve only active carriers")
    public ResponseEntity<List<CarrierResponse>> getActiveCarriers() {
        log.debug("Fetching active carriers");
        List<Carrier> carriers = carrierRepository.findAllActive();
        List<CarrierResponse> response = carrierMapper.toResponseList(carriers);
        return ResponseEntity.ok(response);
    }
}
