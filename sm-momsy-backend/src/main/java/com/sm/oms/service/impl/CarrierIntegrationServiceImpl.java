// CarrierIntegrationServiceImpl.java
package com.sm.oms.service.impl;

import com.sm.oms.config.ApplicationProperties;
import com.sm.oms.config.CarrierIntegrationProperties;
import com.sm.oms.domain.entity.Carrier;
import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.domain.repository.CarrierRepository;
import com.sm.oms.domain.repository.TrackingContainerRepository;
import com.sm.oms.exception.ErrorCode;
import com.sm.oms.exception.custom.CarrierIntegrationException;
import com.sm.oms.exception.custom.ResourceNotFoundException;
import com.sm.oms.integration.carrier.CarrierAdapter;
import com.sm.oms.integration.carrier.CarrierAdapterFactory;
import com.sm.oms.integration.model.StandardizedTrackingData;
import com.sm.oms.service.CarrierIntegrationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;
//CarrierIntegrationServiceImpl.java - ADD CONFIG CHECK

//✅ ADD to dependencies
@Slf4j
@Service
@RequiredArgsConstructor
public class CarrierIntegrationServiceImpl implements CarrierIntegrationService {

	private final CarrierAdapterFactory adapterFactory;
	private final CarrierRepository carrierRepository;
	private final TrackingContainerRepository trackingRepository;
	private final CarrierIntegrationProperties carrierProperties;
	private final ApplicationProperties applicationProperties;

	@Override
	@Transactional(readOnly = true, noRollbackFor = {CarrierIntegrationException.class} )
	public StandardizedTrackingData fetchTrackingData(String trackingNumber, UUID carrierId) {
		log.info("Fetching tracking data for: {} from carrier: {}", trackingNumber, carrierId);

		// Validate tracking number format
		if (trackingNumber == null || trackingNumber.trim().isEmpty()) {
			throw new IllegalArgumentException("Tracking number cannot be empty");
		}

		// Get carrier
		Carrier carrier = carrierRepository.findById(carrierId)
				.orElseThrow(() -> new ResourceNotFoundException(ErrorCode.CARRIER_NOT_FOUND,
						"Carrier not found with id: " + carrierId));

		// ✅ NEW: Check if carrier integration is enabled globally
		if (!isCarrierIntegrationEnabled(carrier.getCode())) {
			log.warn("Carrier integration disabled for: {}", carrier.getCode());
			return StandardizedTrackingData.builder().trackingNumber(trackingNumber).carrierCode(carrier.getCode())
					.dataAvailable(false).errorMessage("Carrier integration is disabled in configuration")
					.fetchedAt(LocalDateTime.now()).build();
		}

		// Check if API enabled for carrier
		if (!carrier.getApiEnabled()) {
			log.warn("API not enabled for carrier: {}", carrier.getCode());
			return StandardizedTrackingData.builder().trackingNumber(trackingNumber).carrierCode(carrier.getCode())
					.dataAvailable(false).errorMessage("API not enabled for carrier: " + carrier.getName())
					.fetchedAt(LocalDateTime.now()).build();
		}

		// Check if adapter exists
		if (!adapterFactory.hasAdapter(carrier.getCode())) {
			log.error("No adapter available for carrier: {}", carrier.getCode());
			return StandardizedTrackingData.builder().trackingNumber(trackingNumber).carrierCode(carrier.getCode())
					.dataAvailable(false)
					.errorMessage("No integration adapter available for carrier: " + carrier.getName())
					.fetchedAt(LocalDateTime.now()).build();
		}

		// Get appropriate adapter
		CarrierAdapter adapter = adapterFactory.getAdapter(carrier.getCode());

		// Validate tracking number format
		if (!adapter.isValidTrackingNumber(trackingNumber)) {
			log.warn("Invalid tracking number format for {}: {}", carrier.getCode(), trackingNumber);
			return StandardizedTrackingData.builder().trackingNumber(trackingNumber).carrierCode(carrier.getCode())
					.dataAvailable(false).errorMessage("Invalid tracking number format for " + carrier.getName())
					.fetchedAt(LocalDateTime.now()).build();
		}

		// Fetch data via adapter
		StandardizedTrackingData data = adapter.fetchTracking(trackingNumber);
		if (!data.getDataAvailable() && data.getErrorMessage() != null) {
			throw new CarrierIntegrationException(ErrorCode.CARRIER_INTEGRATION_ERROR, data.getErrorMessage());
		}

		log.info("Successfully fetched tracking data for: {} (dataAvailable: {})", trackingNumber,
				data.getDataAvailable());
		return data;

	}

	// ✅ NEW: Check if carrier integration is enabled
	private boolean isCarrierIntegrationEnabled(String carrierCode) {
		// Check if in dev mode and should use mock
		if (applicationProperties.getDeploy().isDevMode()) {
			// In dev mode, if mock is enabled, allow it
			return true;
		}

		// Check carrier-specific configuration
		switch (carrierCode) {
		case "MAEU":
			return carrierProperties.getMaersk().getEnabled() != null && carrierProperties.getMaersk().getEnabled();
		case "MSCU":
			return carrierProperties.getMsc().getEnabled() != null && carrierProperties.getMsc().getEnabled();
		case "CMAU":
			return carrierProperties.getCmacgm() != null && carrierProperties.getCmacgm().getEnabled() != null
					&& carrierProperties.getCmacgm().getEnabled();
		default:
			return false;
		}
	}

	@Override
	@Transactional(readOnly = true)
	public StandardizedTrackingData refreshTracking(UUID trackingId) {
		log.info("Refreshing tracking: {}", trackingId);

		// Load tracking from DB
		TrackingContainer tracking = trackingRepository.findById(trackingId)
				.orElseThrow(() -> new ResourceNotFoundException(ErrorCode.TRACKING_NOT_FOUND,
						"Tracking not found with id: " + trackingId));

		// Fetch new data
		return fetchTrackingData(tracking.getTrackingNumber(), tracking.getCarrier().getId());
	}

	@Override
	@Transactional(readOnly = true)
	public boolean testCarrierConnection(UUID carrierId) {
		log.info("Testing carrier connection: {}", carrierId);

		try {
			// Get carrier
			Carrier carrier = carrierRepository.findById(carrierId)
					.orElseThrow(() -> new ResourceNotFoundException(ErrorCode.CARRIER_NOT_FOUND,
							"Carrier not found with id: " + carrierId));

			// Check if integration enabled
			if (!isCarrierIntegrationEnabled(carrier.getCode())) {
				log.warn("Carrier integration disabled for: {}", carrier.getCode());
				return false;
			}

			// Check if API enabled
			if (!carrier.getApiEnabled()) {
				log.warn("API not enabled for carrier: {}", carrier.getCode());
				return false;
			}

			// Check if adapter exists
			if (!adapterFactory.hasAdapter(carrier.getCode())) {
				log.error("No adapter available for carrier: {}", carrier.getCode());
				return false;
			}

			// Get adapter
			CarrierAdapter adapter = adapterFactory.getAdapter(carrier.getCode());

			// Try to fetch data for a test tracking number
			String testTrackingNumber = "MAEU1234567"; // Mock test number
			StandardizedTrackingData testData = adapter.fetchTracking(testTrackingNumber);

			// Connection is OK if we got a response (even if no data)
			boolean connectionOk = testData != null;
			log.info("Carrier connection test result for {}: {}", carrier.getCode(), connectionOk);
			return connectionOk;

		} catch (Exception ex) {
			log.error("Carrier connection test failed", ex);
			return false;
		}
	}
}