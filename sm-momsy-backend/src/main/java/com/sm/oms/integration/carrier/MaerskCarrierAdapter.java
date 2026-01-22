// MaerskCarrierAdapter.java - FIXED VERSION
package com.sm.oms.integration.carrier;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.sm.oms.client.maersk.api.EventsApi;
import com.sm.oms.client.maersk.model.*;
import com.sm.oms.client.maersk.model.Event.EventTypeEnum;
import com.sm.oms.config.MaerskClientConfig;
import com.sm.oms.domain.entity.enums.EventType;
import com.sm.oms.domain.entity.enums.LifecycleState;
import com.sm.oms.domain.entity.enums.TrackingNumberType;
import com.sm.oms.integration.model.StandardizedTrackingData;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.*;

@Slf4j
@Component
@RequiredArgsConstructor
public class MaerskCarrierAdapter implements CarrierAdapter {

	private final EventsApi maerskEventsApi;
	private final MaerskClientConfig maerskClientConfig;
	private final ObjectMapper objectMapper = new ObjectMapper().registerModule(new JavaTimeModule())
			.enable(SerializationFeature.INDENT_OUTPUT);

	@Override
	public String getCarrierCode() {
		return "MAEU";
	}

	@Override
	public StandardizedTrackingData fetchTracking(String trackingNumber) {
	    // ✅ Auto-detect type and delegate
	    TrackingNumberType type = detectTrackingNumberType(trackingNumber);
	    log.info("🔍 Auto-detected type: {} for {}", type, trackingNumber);
	    
	    if (type == TrackingNumberType.UNKNOWN) {
	        // Try all three sequentially
	        log.warn("⚠️ Unknown format - trying all identifier types");
	        
	        // Try Equipment Reference first (most common)
	        StandardizedTrackingData result = fetchTrackingWithType(
	            trackingNumber, 
	            TrackingNumberType.EQUIPMENT_REFERENCE
	        );
	        if (result.getDataAvailable()) return result;
	        
	        // Try Booking Reference
	        result = fetchTrackingWithType(
	            trackingNumber,
	            TrackingNumberType.CARRIER_BOOKING_REFERENCE
	        );
	        if (result.getDataAvailable()) return result;
	        
	        // Try Transport Document
	        result = fetchTrackingWithType(
	            trackingNumber,
	            TrackingNumberType.TRANSPORT_DOCUMENT_REFERENCE
	        );
	        return result;
	    }
	    
	    return fetchTrackingWithType(trackingNumber, type);
	}

	@Override
	public StandardizedTrackingData normalizeData(String trackingNumber, Object rawResponse) {
		if (!(rawResponse instanceof Events)) {
			throw new IllegalArgumentException("Invalid response type for Maersk adapter");
		}

		Events events = (Events) rawResponse;

		if (events.getEvents() == null || events.getEvents().isEmpty()) {
			log.warn("⚠️ No events found for tracking number: {}", trackingNumber);
			return StandardizedTrackingData.builder().trackingNumber(trackingNumber).carrierCode(getCarrierCode())
					.dataAvailable(false).fetchedAt(LocalDateTime.now()).build();
		}

		// ✅ Sort events by timestamp DESC (most recent first)
		List<Event> sortedEvents = new ArrayList<>(events.getEvents());
		sortedEvents.sort((e1, e2) -> {
			OffsetDateTime t1 = e1.getEventDateTime();
			OffsetDateTime t2 = e2.getEventDateTime();
			if (t1 == null || t2 == null)
				return 0;
			return t2.compareTo(t1);
		});

		// ✅ FIX: Trova l'evento PIÙ RECENTE con una location valida
		Event latestEventWithLocation = findLatestEventWithLocation(sortedEvents);

		if (latestEventWithLocation == null) {
			log.warn("⚠️ No event with valid location found for: {}", trackingNumber);
			latestEventWithLocation = sortedEvents.get(0); // Fallback all'ultimo evento
		}

		// ✅ Log della location trovata
		String currentLocation = extractLocation(latestEventWithLocation);
		String currentLocationCode = extractLocationCode(latestEventWithLocation);

		log.info("📍 Current location for {}: {} ({})", trackingNumber,
				currentLocation != null ? currentLocation : "N/A",
				currentLocationCode != null ? currentLocationCode : "N/A");

		// Map events
		List<StandardizedTrackingData.StandardizedEvent> standardizedEvents = new ArrayList<>();
		for (Event event : sortedEvents) {
			standardizedEvents.add(mapMaerskEventToStandard(event));
		}

		// ✅ Extract ETA from future ARRI events
		LocalDateTime estimatedArrival = extractEstimatedArrival(sortedEvents);

		// Determine lifecycle state
		LifecycleState lifecycleState = determineLifecycleState(latestEventWithLocation);

		return StandardizedTrackingData.builder().trackingNumber(trackingNumber).carrierCode(getCarrierCode())
				.currentLocation(currentLocation).currentLocationCode(currentLocationCode)
				.suggestedLifecycleState(lifecycleState).estimatedArrival(estimatedArrival)
				.vesselName(extractVesselName(latestEventWithLocation))
				.voyageNumber(extractVoyageNumber(latestEventWithLocation)).events(standardizedEvents)
				.rawData(convertToMap(events)).fetchedAt(LocalDateTime.now()).dataAvailable(true).build();
	}

	/**
	 * ✅ NEW: Trova l'evento più recente con una location valida Alcuni eventi
	 * potrebbero non avere location, quindi cerchiamo il primo che ce l'ha
	 */
	private Event findLatestEventWithLocation(List<Event> sortedEvents) {
		for (Event event : sortedEvents) {
			// ✅ Controlla se l'evento ha una location valida
			String location = extractLocation(event);
			String locationCode = extractLocationCode(event);

			if ((location != null && !location.trim().isEmpty())
					|| (locationCode != null && !locationCode.trim().isEmpty())) {

				log.debug("✅ Found latest event with location: {} at {} ({})", event.getEventType(),
						location != null ? location : "N/A", locationCode != null ? locationCode : "N/A");

				return event;
			}
		}

		log.warn("⚠️ No event with valid location found");
		return null;
	}

	/**
	 * ✅ Extract ETA from future ARRI (Arrival) transport events Looks for the
	 * earliest future ARRI event with PLN/EST classifier
	 */
	private LocalDateTime extractEstimatedArrival(List<Event> events) {
		LocalDateTime now = LocalDateTime.now();

		return events.stream().filter(e -> e instanceof TransportEvent).map(e -> (TransportEvent) e)
				.filter(te -> te.getTransportEventTypeCode() == TransportEvent.TransportEventTypeCodeEnum.ARRI)
				.filter(te -> {
					// Only consider planned or estimated arrivals
					String classifier = te.getEventClassifierCode();
					return "PLN".equals(classifier) || "EST".equals(classifier);
				}).filter(te -> {
					// Only future arrivals
					LocalDateTime eventTime = te.getEventDateTime() != null ? te.getEventDateTime().toLocalDateTime()
							: null;
					return eventTime != null && eventTime.isAfter(now);
				}).map(te -> te.getEventDateTime().toLocalDateTime()).min(LocalDateTime::compareTo) // Get earliest
																									// future arrival
				.orElse(null);
	}

	// ============================================
	// EVENT MAPPING - COMPREHENSIVE
	// ============================================

	private StandardizedTrackingData.StandardizedEvent mapMaerskEventToStandard(Event event) {
		return StandardizedTrackingData.StandardizedEvent.builder().eventType(mapMaerskEventType(event))
				.eventTimestamp(event.getEventDateTime() != null ? event.getEventDateTime().toLocalDateTime() : null)
				.description(buildEventDescription(event)).locationName(extractLocation(event))
				.locationCode(extractLocationCode(event)).vesselName(extractVesselName(event))
				.voyageNumber(extractVoyageNumber(event)).additionalData(convertToMap(event)).build();
	}

	/**
	 * ✅ COMPREHENSIVE EVENT TYPE MAPPING
	 */
	private EventType mapMaerskEventType(Event event) {
		// 1️⃣ EQUIPMENT EVENTS
		if (event instanceof EquipmentEvent) {
			EquipmentEvent ee = (EquipmentEvent) event;
			if (ee.getEquipmentEventTypeCode() != null) {
				switch (ee.getEquipmentEventTypeCode()) {
				case LOAD:
					return EventType.LOADED;
				case DISC:
					return EventType.ARRIVED_PORT;
				case GTIN:
					return EventType.IN_TRANSIT;
				case GTOT:
					return EventType.OUT_FOR_DELIVERY;
				case STUF:
					return EventType.LOADED;
				case STRP:
					return EventType.ARRIVED_PORT;
				case PICK:
					return EventType.OUT_FOR_DELIVERY;
				case DROP:
					return EventType.DELIVERED;
				case RSEA:
					return EventType.IN_TRANSIT;
				case RMVD:
					return EventType.UNKNOWN;
				case INSP:
					return EventType.IN_CUSTOMS;
				default:
					return EventType.UNKNOWN;
				}
			}
		}

		// 2️⃣ SHIPMENT EVENTS
		if (event instanceof ShipmentEvent) {
			ShipmentEvent se = (ShipmentEvent) event;
			if (se.getShipmentEventTypeCode() != null) {
				switch (se.getShipmentEventTypeCode()) {
				case RECE:
					return EventType.LOADED;
				case DRFT:
					return EventType.UNKNOWN;
				case PENA:
				case PENU:
				case REJE:
				case HOLD:
					return EventType.ON_HOLD;
				case APPR:
				case ISSU:
				case SUBM:
				case CONF:
					return EventType.DEPARTED;
				case SURR:
				case CMPL:
					return EventType.DELIVERED;
				case VOID:
					return EventType.RETURNED;
				case RELS:
					return EventType.CUSTOMS_RELEASED;
				default:
					return EventType.UNKNOWN;
				}
			}
		}

		// 3️⃣ TRANSPORT EVENTS
		if (event instanceof TransportEvent) {
			TransportEvent te = (TransportEvent) event;
			if (te.getTransportEventTypeCode() != null) {
				switch (te.getTransportEventTypeCode()) {
				case ARRI:
					return EventType.ARRIVED_PORT;
				case DEPA:
					return EventType.DEPARTED;
				default:
					return EventType.UNKNOWN;
				}
			}
		}

		return EventType.UNKNOWN;
	}

	/**
	 * ✅ COMPREHENSIVE LIFECYCLE STATE MAPPING
	 */
	private LifecycleState determineLifecycleState(Event latestEvent) {
		// Equipment Events
		if (latestEvent instanceof EquipmentEvent) {
			EquipmentEvent ee = (EquipmentEvent) latestEvent;
			if (ee.getEquipmentEventTypeCode() != null) {
				switch (ee.getEquipmentEventTypeCode()) {
				case LOAD:
				case STUF:
					return LifecycleState.LOADED;
				case DISC:
				case STRP:
					return LifecycleState.ARRIVED_AT_PORT;
				case GTIN:
				case RSEA:
					return LifecycleState.IN_TRANSIT;
				case GTOT:
				case PICK:
					return LifecycleState.OUT_FOR_DELIVERY;
				case DROP:
					return LifecycleState.DELIVERED;
				case INSP:
					return LifecycleState.CUSTOMS_CLEARANCE;
				default:
					return LifecycleState.IN_TRANSIT;
				}
			}
		}

		// Shipment Events
		if (latestEvent instanceof ShipmentEvent) {
			ShipmentEvent se = (ShipmentEvent) latestEvent;
			if (se.getShipmentEventTypeCode() != null) {
				switch (se.getShipmentEventTypeCode()) {
				case RECE:
				case APPR:
					return LifecycleState.BOOKING_CONFIRMED;
				case ISSU:
				case CONF:
				case SUBM:
					return LifecycleState.DEPARTED;
				case RELS:
					return LifecycleState.CUSTOMS_CLEARANCE;
				case CMPL:
				case SURR:
					return LifecycleState.DELIVERED;
				case PENA:
				case PENU:
				case REJE:
				case HOLD:
					return LifecycleState.PENDING_DATA;
				case VOID:
					return LifecycleState.CANCELLED;
				default:
					return LifecycleState.IN_TRANSIT;
				}
			}
		}

		// Transport Events
		if (latestEvent instanceof TransportEvent) {
			TransportEvent te = (TransportEvent) latestEvent;
			if (te.getTransportEventTypeCode() != null) {
				switch (te.getTransportEventTypeCode()) {
				case ARRI:
					return LifecycleState.ARRIVED_AT_PORT;
				case DEPA:
					return LifecycleState.DEPARTED;
				default:
					return LifecycleState.IN_TRANSIT;
				}
			}
		}

		return LifecycleState.IN_TRANSIT;
	}

	// ============================================
	// EXTRACTION HELPERS - FIXED
	// ============================================

	/**
	 * Extract tracking number from Maersk Events
	 */
	public String extractTrackingNumberFromEventsData(com.sm.oms.client.maersk.model.Events events) {
		if (events == null || events.getEvents() == null || events.getEvents().isEmpty()) {
			return null;
		}

		for (var event : events.getEvents()) {
			// 1. Try references array
			if (event.getEventType() != null && event.getEventType().equals(EventTypeEnum.EQUIPMENT)
					&& event instanceof com.sm.oms.client.maersk.model.EquipmentEvent) {
				return ((com.sm.oms.client.maersk.model.EquipmentEvent) event).getEquipmentReference();
			}

			if (event.getReferences() != null) {
				for (var ref : event.getReferences()) {
					if ("EQ".equals(ref.getReferenceType())) {
						return ref.getReferenceValue();
					}
				}
			}
		}

		// 2. Try documentReferences - disponibile solo su TransportEvent e
		// EquipmentEvent
		for (var event : events.getEvents()) {
			List<com.sm.oms.client.maersk.model.DocumentReference> documentReferences = null;

			// Controlla il tipo di evento e accedi a documentReferences
			if (event instanceof com.sm.oms.client.maersk.model.TransportEvent) {
				documentReferences = ((com.sm.oms.client.maersk.model.TransportEvent) event)
						.getDocumentReferences();
			} else if (event instanceof com.sm.oms.client.maersk.model.EquipmentEvent) {
				documentReferences = ((com.sm.oms.client.maersk.model.EquipmentEvent) event)
						.getDocumentReferences();
			}

			if (documentReferences != null) {
				for (var docRef : documentReferences) {
					if ("BKG".equals(docRef.getDocumentReferenceType())) {
						return docRef.getDocumentReferenceValue();
					}
				}
			}
		}

		log.warn("⚠️ Could not extract tracking number from Maersk events");
		return null;
	}

	/**
	 * ✅ FIXED: Estrae location name da tutte le sorgenti possibili
	 */
	private String extractLocation(Event event) {
		if (event == null) {
			return null;
		}

		// 1️⃣ Try eventLocation (only for EquipmentEvent)
		if (event instanceof EquipmentEvent) {
			EquipmentEvent ee = (EquipmentEvent) event;
			if (ee.getEventLocation() != null && ee.getEventLocation().getLocationName() != null) {
				String location = ee.getEventLocation().getLocationName();
				log.debug("📍 Found location from eventLocation: {}", location);
				return location;
			}
		}

		// 2️⃣ Try transportCall.location (for all event types)
		TransportCall tc = null;
		if (event instanceof TransportEvent) {
			tc = ((TransportEvent) event).getTransportCall();
		} else if (event instanceof EquipmentEvent) {
			tc = ((EquipmentEvent) event).getTransportCall();
		}

		if (tc != null && tc.getLocation() != null && tc.getLocation().getLocationName() != null) {
			String location = tc.getLocation().getLocationName();
			log.debug("📍 Found location from transportCall: {}", location);
			return location;
		}

		log.debug("⚠️ No location found for event type: {}", event.getEventType());
		return null;
	}

	/**
	 * ✅ FIXED: Estrae location code da tutte le sorgenti possibili
	 */
	private String extractLocationCode(Event event) {
		if (event == null) {
			return null;
		}

		// 1️⃣ Try eventLocation (only for EquipmentEvent)
		if (event instanceof EquipmentEvent) {
			EquipmentEvent ee = (EquipmentEvent) event;
			if (ee.getEventLocation() != null && ee.getEventLocation().getUnLocationCode() != null) {
				String code = ee.getEventLocation().getUnLocationCode();
				log.debug("📍 Found location code from eventLocation: {}", code);
				return code;
			}
		}

		// 2️⃣ Try transportCall (for all event types)
		TransportCall tc = null;
		if (event instanceof TransportEvent) {
			tc = ((TransportEvent) event).getTransportCall();
		} else if (event instanceof EquipmentEvent) {
			tc = ((EquipmentEvent) event).getTransportCall();
		}

		if (tc != null && tc.getUnLocationCode() != null) {
			String code = tc.getUnLocationCode();
			log.debug("📍 Found location code from transportCall: {}", code);
			return code;
		}

		log.debug("⚠️ No location code found for event type: {}", event.getEventType());
		return null;
	}

	private String extractVesselName(Event event) {
		TransportCall tc = null;
		if (event instanceof TransportEvent) {
			tc = ((TransportEvent) event).getTransportCall();
		} else if (event instanceof EquipmentEvent) {
			tc = ((EquipmentEvent) event).getTransportCall();
		}

		if (tc != null && tc.getVessel() != null) {
			return tc.getVessel().getVesselName();
		}
		return null;
	}

	private String extractVoyageNumber(Event event) {
		TransportCall tc = null;
		if (event instanceof TransportEvent) {
			tc = ((TransportEvent) event).getTransportCall();
		} else if (event instanceof EquipmentEvent) {
			tc = ((EquipmentEvent) event).getTransportCall();
		}

		if (tc != null) {
			String voyage = tc.getExportVoyageNumber();
			if (voyage != null)
				return voyage;

			voyage = tc.getImportVoyageNumber();
			if (voyage != null)
				return voyage;

			return tc.getCarrierVoyageNumber();
		}
		return null;
	}
	
	@Override
	public TrackingNumberType detectTrackingNumberType(String trackingNumber) {
	    if (trackingNumber == null || trackingNumber.trim().isEmpty()) {
	        return TrackingNumberType.UNKNOWN;
	    }
	    
	    String normalized = trackingNumber.trim().toUpperCase();
	    
	    // Standard ISO Container Number: 4 Letters + 7 Digits
	    if (normalized.matches("^[A-Z]{4}[0-9]{7}$")) {
	        return TrackingNumberType.EQUIPMENT_REFERENCE;
	    }
	    
		 // Maersk Booking Reference (MAEU): 7-15 caratteri alfanumerici, spesso solo numerici
		 // La logica si basa sul formato del numero, non sul prefisso MAEU che è nel campo SCAC.
		 // Usiamo [0-9] per catturare il formato specifico nell'immagine.
		 if (normalized.matches("^[0-9]{7,15}$")) {
		     return TrackingNumberType.CARRIER_BOOKING_REFERENCE;
		 }
	    
	    // Transport Document (B/L): various formats
	    if (normalized.matches("^[A-Z]{4}[0-9]{8,12}$")) {
	        return TrackingNumberType.TRANSPORT_DOCUMENT_REFERENCE;
	    }
	    
	    return TrackingNumberType.UNKNOWN;
	}
	
	
	@Override
	public StandardizedTrackingData fetchTrackingWithType(
	    String trackingNumber,
	    TrackingNumberType type
	) {
	    log.info("🚢 Fetching Maersk tracking: {} (type: {})", trackingNumber, type);
	    
	    try {
	        String bearerToken = maerskClientConfig.getOAuthToken();
	        maerskEventsApi.getApiClient().setBearerToken(bearerToken);
	        
	        // ✅ Route to correct API parameter based on type
	        Events response;
	        
	        switch (type) {
	            case EQUIPMENT_REFERENCE:
	                response = maerskEventsApi.eventsGet(
	                    null, // carrierBookingReference
	                    null, // transportDocumentReference
	                    trackingNumber, // ✅ equipmentReference
	                    Arrays.asList("SHIPMENT", "TRANSPORT", "EQUIPMENT"),
	                    null,
	                    Arrays.asList("RECE", "DRFT", "PENA", "PENU", "REJE", "APPR", "ISSU", "SURR", "SUBM", "VOID", "CONF", "REQS", "CMPL", "HOLD", "RELS"),
	                    Arrays.asList("CBR", "BKG", "SHI", "SRM", "TRD", "ARN", "VGM", "CAS", "CUS", "DGD", "OOG"),
	                    Arrays.asList("ARRI", "DEPA"),
	                    null, null, null, null,
	                    Arrays.asList("LOAD", "DISC", "GTIN", "GTOT", "STUF", "STRP", "PICK", "DROP", "RSEA", "RMVD", "INSP"),
	                    100, null, "eventDateTime:ASC", "1"
	                );
	                break;
	                
	            case CARRIER_BOOKING_REFERENCE:
	                response = maerskEventsApi.eventsGet(
	                    trackingNumber, // ✅ carrierBookingReference
	                    null, // transportDocumentReference
	                    null, // equipmentReference
	                    Arrays.asList("SHIPMENT", "TRANSPORT", "EQUIPMENT"),
	                    null,
	                    Arrays.asList("RECE", "DRFT", "PENA", "PENU", "REJE", "APPR", "ISSU", "SURR", "SUBM", "VOID", "CONF", "REQS", "CMPL", "HOLD", "RELS"),
	                    Arrays.asList("CBR", "BKG", "SHI", "SRM", "TRD", "ARN", "VGM", "CAS", "CUS", "DGD", "OOG"),
	                    Arrays.asList("ARRI", "DEPA"),
	                    null, null, null, null,
	                    Arrays.asList("LOAD", "DISC", "GTIN", "GTOT", "STUF", "STRP", "PICK", "DROP", "RSEA", "RMVD", "INSP"),
	                    100, null, "eventDateTime:ASC", "1"
	                );
	                break;
	                
	            case TRANSPORT_DOCUMENT_REFERENCE:
	                response = maerskEventsApi.eventsGet(
	                    null, // carrierBookingReference
	                    trackingNumber, // ✅ transportDocumentReference
	                    null, // equipmentReference
	                    Arrays.asList("SHIPMENT", "TRANSPORT", "EQUIPMENT"),
	                    null,
	                    Arrays.asList("RECE", "DRFT", "PENA", "PENU", "REJE", "APPR", "ISSU", "SURR", "SUBM", "VOID", "CONF", "REQS", "CMPL", "HOLD", "RELS"),
	                    Arrays.asList("CBR", "BKG", "SHI", "SRM", "TRD", "ARN", "VGM", "CAS", "CUS", "DGD", "OOG"),
	                    Arrays.asList("ARRI", "DEPA"),
	                    null, null, null, null,
	                    Arrays.asList("LOAD", "DISC", "GTIN", "GTOT", "STUF", "STRP", "PICK", "DROP", "RSEA", "RMVD", "INSP"),
	                    100, null, "eventDateTime:ASC", "1"
	                );
	                break;
	                
	            default:
	                // ✅ AUTO-DETECT: Try all three in order
	                log.warn("⚠️ Unknown type - attempting auto-detection");
	                return fetchTracking(trackingNumber);
	        }
	        
	        log.info("✅ Received {} events from Maersk", 
	            response.getEvents() != null ? response.getEvents().size() : 0);
	        
	        logRawResponseAsJson(trackingNumber, response);
	        return normalizeData(trackingNumber, response);
	        
	    } catch (Exception ex) {
	        log.error("❌ Error fetching Maersk tracking", ex);
	        return StandardizedTrackingData.builder()
	            .trackingNumber(trackingNumber)
	            .carrierCode(getCarrierCode())
	            .dataAvailable(false)
	            .errorMessage(ex.getMessage())
	            .fetchedAt(LocalDateTime.now())
	            .build();
	    }
	}

	/**
	 * ✅ COMPREHENSIVE EVENT DESCRIPTION BUILDER
	 */
	private String buildEventDescription(Event event) {
		StringBuilder desc = new StringBuilder();

		// Event type description
		if (event instanceof EquipmentEvent) {
			EquipmentEvent ee = (EquipmentEvent) event;
			if (ee.getEquipmentEventTypeCode() != null) {
				desc.append(getEquipmentEventDescription(ee.getEquipmentEventTypeCode()));
			}
		} else if (event instanceof ShipmentEvent) {
			ShipmentEvent se = (ShipmentEvent) event;
			if (se.getShipmentEventTypeCode() != null) {
				desc.append(getShipmentEventDescription(se.getShipmentEventTypeCode()));
			}
		} else if (event instanceof TransportEvent) {
			TransportEvent te = (TransportEvent) event;
			if (te.getTransportEventTypeCode() != null) {
				desc.append(getTransportEventDescription(te.getTransportEventTypeCode()));
			}
		}

		// Add location
		String location = extractLocation(event);
		if (location != null) {
			desc.append(" at ").append(location);
		}

		// Add vessel if available
		String vessel = extractVesselName(event);
		if (vessel != null) {
			desc.append(" (").append(vessel).append(")");
		}

		return desc.toString();
	}

	private String getEquipmentEventDescription(EquipmentEvent.EquipmentEventTypeCodeEnum code) {
		switch (code) {
		case LOAD:
			return "Container loaded";
		case DISC:
			return "Container discharged";
		case GTIN:
			return "Container gated in";
		case GTOT:
			return "Container gated out";
		case STUF:
			return "Container stuffed (loaded)";
		case STRP:
			return "Container stripped (unloaded)";
		case PICK:
			return "Container picked up";
		case DROP:
			return "Container dropped off";
		case RSEA:
			return "Container resealed";
		case RMVD:
			return "Container removed";
		case INSP:
			return "Container inspected";
		default:
			return "Equipment event: " + code;
		}
	}

	private String getShipmentEventDescription(ShipmentEvent.ShipmentEventTypeCodeEnum code) {
		switch (code) {
		case RECE:
			return "Shipment received";
		case DRFT:
			return "Document drafted";
		case PENA:
			return "Pending approval";
		case PENU:
			return "Pending update";
		case REJE:
			return "Document rejected";
		case APPR:
			return "Document approved";
		case ISSU:
			return "Document issued";
		case SURR:
			return "Document surrendered";
		case SUBM:
			return "Document submitted";
		case VOID:
			return "Document voided";
		case CONF:
			return "Shipment confirmed";
		case REQS:
			return "Shipment requested";
		case CMPL:
			return "Shipment completed";
		case HOLD:
			return "Shipment on hold";
		case RELS:
			return "Shipment released";
		default:
			return "Shipment event: " + code;
		}
	}

	private String getTransportEventDescription(TransportEvent.TransportEventTypeCodeEnum code) {
		switch (code) {
		case ARRI:
			return "Vessel arrived";
		case DEPA:
			return "Vessel departed";
		default:
			return "Transport event: " + code;
		}
	}

	private void logRawResponseAsJson(String trackingNumber, Events events) {
		try {
			String json = objectMapper.writeValueAsString(events);
			log.info("📦 RAW MAERSK RESPONSE for {}: \n{}", trackingNumber, json);
		} catch (Exception e) {
			log.warn("⚠️ Could not serialize Maersk response to JSON", e);
		}
	}

	@SuppressWarnings("unchecked")
	private Map<String, Object> convertToMap(Object obj) {
		try {
			return objectMapper.convertValue(obj, Map.class);
		} catch (Exception e) {
			Map<String, Object> map = new HashMap<>();
			map.put("raw", obj.toString());
			return map;
		}
	}
}