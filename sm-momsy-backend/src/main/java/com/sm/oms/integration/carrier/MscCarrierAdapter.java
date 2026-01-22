// MscCarrierAdapter.java
package com.sm.oms.integration.carrier;

import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import com.sm.oms.client.msc.api.EventsApi;
import com.sm.oms.domain.entity.enums.EventType;
import com.sm.oms.domain.entity.enums.LifecycleState;
import com.sm.oms.domain.entity.enums.TrackingNumberType;
import com.sm.oms.integration.model.StandardizedTrackingData;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class MscCarrierAdapter implements CarrierAdapter {

    private final EventsApi mscEventsApi;
    @Override
    public String getCarrierCode() {
        return "MSCU";
    }
    
    @Override
    public TrackingNumberType detectTrackingNumberType(String trackingNumber) {
        if (trackingNumber == null) {
            return TrackingNumberType.UNKNOWN;
        }
        
        String normalized = trackingNumber.toUpperCase();
        
        // Standard ISO Container Number
        if (normalized.matches("^[A-Z]{4}[0-9]{7}$")) {
            return TrackingNumberType.EQUIPMENT_REFERENCE;
        }
        
        // MSC B/L Format: MSCU/MEDU + 2 Letters + 6 Digits
        if (normalized.matches("^(MSCU|MEDU)[A-Z]{2}[0-9]{6}$")) {
            return TrackingNumberType.TRANSPORT_DOCUMENT_REFERENCE;
        }
        
        // Generic Booking/B/L Format
        if (normalized.matches("^[A-Z]{4}[A-Z0-9]{8,12}$")) {
            return TrackingNumberType.CARRIER_BOOKING_REFERENCE;
        }
        
        return TrackingNumberType.UNKNOWN;
    }

    @Override
    public StandardizedTrackingData fetchTrackingWithType(
        String trackingNumber,
        TrackingNumberType type
    ) {
        log.info("🔵 Fetching MSC tracking: {} (type: {})", trackingNumber, type);
        
        try {
            // ✅ MSC API accepts all three in any parameter
            // But we route correctly for better performance
            Object response;
            
            switch (type) {
                case EQUIPMENT_REFERENCE:
                    response = mscEventsApi.gETEvents(
                        null, // carrierBookingReference
                        null, // transportDocumentReference
                        trackingNumber // ✅ equipmentReference
                    );
                    break;
                    
                case CARRIER_BOOKING_REFERENCE:
                    response = mscEventsApi.gETEvents(
                        trackingNumber, // ✅ carrierBookingReference
                        null,
                        null
                    );
                    break;
                    
                case TRANSPORT_DOCUMENT_REFERENCE:
                    response = mscEventsApi.gETEvents(
                        null,
                        trackingNumber, // ✅ transportDocumentReference
                        null
                    );
                    break;
                    
                default:
                    // Try equipment first (most common)
                    response = mscEventsApi.gETEvents(null, null, trackingNumber);
                    break;
            }
            
            logRawResponseAsJson(trackingNumber, response);
            return normalizeData(trackingNumber, response);
            
        } catch (Exception ex) {
            log.error("❌ Error fetching MSC tracking", ex);
            return buildNoDataResponse(trackingNumber);
        }
    }

    @Override
    public StandardizedTrackingData fetchTracking(String trackingNumber) {
        TrackingNumberType type = detectTrackingNumberType(trackingNumber);
        log.info("🔍 Auto-detected type: {} for {}", type, trackingNumber);
        return fetchTrackingWithType(trackingNumber, type);
    }

    @Override
    public boolean isValidTrackingNumber(String trackingNumber) {
        TrackingNumberType type = detectTrackingNumberType(trackingNumber);
        return type != TrackingNumberType.UNKNOWN;
    }

    @Override
    public StandardizedTrackingData normalizeData(String trackingNumber, Object rawResponse) {
        if (rawResponse == null) {
            return buildNoDataResponse(trackingNumber);
        }

        try {
            // MSC ritorna un array di eventi (basandoti sul tuo OpenAPI spec)
            List<Map<String, Object>> events = extractEvents(rawResponse);

            if (events == null || events.isEmpty()) {
                return buildNoDataResponse(trackingNumber);
            }

            // Ordina eventi per timestamp DESC
            List<Map<String, Object>> sortedEvents = events.stream()
                    .sorted((e1, e2) -> {
                        LocalDateTime t1 = extractEventTimestamp(e1);
                        LocalDateTime t2 = extractEventTimestamp(e2);
                        if (t1 == null || t2 == null) return 0;
                        return t2.compareTo(t1); // DESC
                    })
                    .collect(Collectors.toList());

            Map<String, Object> latestEvent = sortedEvents.get(0);

            // Mappa eventi
            List<StandardizedTrackingData.StandardizedEvent> standardizedEvents = 
                    sortedEvents.stream()
                            .map(this::mapMscEventToStandard)
                            .collect(Collectors.toList());

            // Determina lifecycle state
            LifecycleState lifecycleState = determineLifecycleState(latestEvent);

            return StandardizedTrackingData.builder()
                    .trackingNumber(trackingNumber)
                    .carrierCode(getCarrierCode())
                    .currentLocation(extractLocation(latestEvent))
                    .currentLocationCode(extractLocationCode(latestEvent))
                    .estimatedArrival(extractEta(sortedEvents))
                    .suggestedLifecycleState(lifecycleState)
                    .vesselName(extractVesselName(latestEvent))
                    .voyageNumber(extractVoyageNumber(latestEvent))
                    .events(standardizedEvents)
                    .rawData(convertToMap(rawResponse))
                    .fetchedAt(LocalDateTime.now())
                    .dataAvailable(true)
                    .build();

        } catch (Exception ex) {
            log.error("Error normalizing MSC data for {}", trackingNumber, ex);
            return buildNoDataResponse(trackingNumber);
        }
    }

    // ==================== EXTRACTION METHODS ====================

    @SuppressWarnings("unchecked")
    private List<Map<String, Object>> extractEvents(Object response) {
        if (response instanceof List) {
            return (List<Map<String, Object>>) response;
        }
        if (response instanceof Map) {
            Map<String, Object> map = (Map<String, Object>) response;
            if (map.containsKey("events")) {
                return (List<Map<String, Object>>) map.get("events");
            }
        }
        return Collections.emptyList();
    }

    private LocalDateTime extractEventTimestamp(Map<String, Object> event) {
        Object timestamp = event.get("eventDateTime");
        if (timestamp == null) return null;
        
        if (timestamp instanceof OffsetDateTime) {
            return ((OffsetDateTime) timestamp).toLocalDateTime();
        }
        if (timestamp instanceof String) {
            try {
                return OffsetDateTime.parse((String) timestamp).toLocalDateTime();
            } catch (Exception e) {
                log.warn("Failed to parse timestamp: {}", timestamp);
                return null;
            }
        }
        return null;
    }

    private LocalDateTime extractEta(List<Map<String, Object>> events) {
        // Cerca l'evento ARRI (Arrival) più recente di tipo EST (Estimated)
        return events.stream()
                .filter(e -> {
                    String eventType = (String) getNestedValue(e, "transportEventTypeCode");
                    String classifier = (String) e.get("eventClassifierCode");
                    return "ARRI".equals(eventType) && "EST".equals(classifier);
                })
                .map(this::extractEventTimestamp)
                .filter(Objects::nonNull)
                .findFirst()
                .orElse(null);
    }
    @SuppressWarnings("unchecked")
    private String extractLocation(Map<String, Object> event) {
        Object location = event.get("eventLocation");
        if (location instanceof Map) {
            Map<String, Object> loc = (Map<String, Object>) location;
            return (String) loc.get("locationName");
        }
        return null;
    }
    @SuppressWarnings("unchecked")
    private String extractLocationCode(Map<String, Object> event) {
        Object location = event.get("eventLocation");
        if (location instanceof Map) {
            Map<String, Object> loc = (Map<String, Object>) location;
            return (String) loc.get("unLocationCode");
        }
        return null;
    }

    private String extractVesselName(Map<String, Object> event) {
        return (String) getNestedValue(event, "transportCall", "vessel", "vesselName");
    }
    @SuppressWarnings("unchecked")
    private String extractVoyageNumber(Map<String, Object> event) {
        Object transportCall = event.get("transportCall");
        if (transportCall instanceof Map) {
            Map<String, Object> tc = (Map<String, Object>) transportCall;
            String exportVoyage = (String) tc.get("exportVoyageNumber");
            String importVoyage = (String) tc.get("importVoyageNumber");
            return exportVoyage != null ? exportVoyage : importVoyage;
        }
        return null;
    }

    // ==================== MAPPING METHODS ====================

    private StandardizedTrackingData.StandardizedEvent mapMscEventToStandard(Map<String, Object> event) {
        return StandardizedTrackingData.StandardizedEvent.builder()
                .eventType(mapMscEventType(event))
                .eventTimestamp(extractEventTimestamp(event))
                .description(buildEventDescription(event))
                .locationName(extractLocation(event))
                .locationCode(extractLocationCode(event))
                .vesselName(extractVesselName(event))
                .voyageNumber(extractVoyageNumber(event))
                .additionalData(event)
                .build();
    }

    private EventType mapMscEventType(Map<String, Object> event) {
        String eventType = (String) event.get("eventType");
        
        // 1️⃣ EQUIPMENT EVENTS
        if ("EQUIPMENT".equals(eventType)) {
            String equipmentCode = (String) event.get("equipmentEventTypeCode");
            if (equipmentCode != null) {
                switch (equipmentCode) {
                    case "LOAD": return EventType.LOADED;
                    case "DISC": return EventType.ARRIVED_PORT;
                    case "GTIN": return EventType.IN_TRANSIT;
                    case "GTOT": return EventType.OUT_FOR_DELIVERY;
                    case "STUF": return EventType.LOADED;
                    case "STRP": return EventType.ARRIVED_PORT;
                    case "PICK": return EventType.OUT_FOR_DELIVERY;
                    case "DROP": return EventType.DELIVERED;
                    case "RSEA": return EventType.IN_TRANSIT;
                    case "RMVD": return EventType.UNKNOWN;
                    case "INSP": return EventType.IN_CUSTOMS;
                    default: return EventType.UNKNOWN;
                }
            }
        }
        
        // 2️⃣ SHIPMENT EVENTS
        if ("SHIPMENT".equals(eventType)) {
            String shipmentCode = (String) event.get("shipmentEventTypeCode");
            if (shipmentCode != null) {
                switch (shipmentCode) {
                    case "RECE": return EventType.LOADED;
                    case "DRFT": return EventType.UNKNOWN;
                    case "PENA": return EventType.ON_HOLD;
                    case "PENU": return EventType.ON_HOLD;
                    case "REJE": return EventType.ON_HOLD;
                    case "APPR": return EventType.DEPARTED;
                    case "ISSU": return EventType.DEPARTED;
                    case "SURR": return EventType.DELIVERED;
                    case "SUBM": return EventType.DEPARTED;
                    case "VOID": return EventType.RETURNED;
                    case "CONF": return EventType.DEPARTED;
                    case "REQS": return EventType.UNKNOWN;
                    case "CMPL": return EventType.DELIVERED;
                    case "HOLD": return EventType.ON_HOLD;
                    case "RELS": return EventType.CUSTOMS_RELEASED;
                    default: return EventType.UNKNOWN;
                }
            }
        }
        
        // 3️⃣ TRANSPORT EVENTS
        if ("TRANSPORT".equals(eventType)) {
            String transportCode = (String) event.get("transportEventTypeCode");
            if (transportCode != null) {
                switch (transportCode) {
                    case "ARRI": return EventType.ARRIVED_PORT;
                    case "DEPA": return EventType.DEPARTED;
                    default: return EventType.UNKNOWN;
                }
            }
        }
        
        return EventType.UNKNOWN;
    }

    private LifecycleState determineLifecycleState(Map<String, Object> latestEvent) {
        String eventType = (String) latestEvent.get("eventType");
        
        // Equipment Events
        if ("EQUIPMENT".equals(eventType)) {
            String code = (String) latestEvent.get("equipmentEventTypeCode");
            if (code != null) {
                switch (code) {
                    case "LOAD":
                    case "STUF":
                        return LifecycleState.LOADED;
                    case "DISC":
                    case "STRP":
                        return LifecycleState.ARRIVED_AT_PORT;
                    case "GTIN":
                    case "RSEA":
                        return LifecycleState.IN_TRANSIT;
                    case "GTOT":
                    case "PICK":
                        return LifecycleState.OUT_FOR_DELIVERY;
                    case "DROP":
                        return LifecycleState.DELIVERED;
                    case "INSP":
                        return LifecycleState.CUSTOMS_CLEARANCE;
                    default:
                        return LifecycleState.IN_TRANSIT;
                }
            }
        }

        // Shipment Events
        if ("SHIPMENT".equals(eventType)) {
            String code = (String) latestEvent.get("shipmentEventTypeCode");
            if (code != null) {
                switch (code) {
                    case "RECE":
                    case "APPR":
                        return LifecycleState.BOOKING_CONFIRMED;
                    case "ISSU":
                    case "CONF":
                    case "SUBM":
                        return LifecycleState.DEPARTED;
                    case "RELS":
                        return LifecycleState.CUSTOMS_CLEARANCE;
                    case "CMPL":
                    case "SURR":
                        return LifecycleState.DELIVERED;
                    case "PENA":
                    case "PENU":
                    case "REJE":
                    case "HOLD":
                        return LifecycleState.PENDING_DATA;
                    case "VOID":
                        return LifecycleState.CANCELLED;
                    default:
                        return LifecycleState.IN_TRANSIT;
                }
            }
        }

        // Transport Events
        if ("TRANSPORT".equals(eventType)) {
            String code = (String) latestEvent.get("transportEventTypeCode");
            if (code != null) {
                switch (code) {
                    case "ARRI":
                        return LifecycleState.ARRIVED_AT_PORT;
                    case "DEPA":
                        return LifecycleState.DEPARTED;
                    default:
                        return LifecycleState.IN_TRANSIT;
                }
            }
        }

        return LifecycleState.IN_TRANSIT;
    }


    private String buildEventDescription(Map<String, Object> event) {
        // Try to get description from event
        String description = (String) event.get("description");
        if (description != null && !description.isEmpty()) {
            return description;
        }
        
        // Build from event codes
        StringBuilder desc = new StringBuilder();
        String eventType = (String) event.get("eventType");
        
        if ("EQUIPMENT".equals(eventType)) {
            String code = (String) event.get("equipmentEventTypeCode");
            desc.append(getEquipmentEventDescription(code));
        } else if ("SHIPMENT".equals(eventType)) {
            String code = (String) event.get("shipmentEventTypeCode");
            desc.append(getShipmentEventDescription(code));
        } else if ("TRANSPORT".equals(eventType)) {
            String code = (String) event.get("transportEventTypeCode");
            desc.append(getTransportEventDescription(code));
        }
        
        String location = extractLocation(event);
        if (location != null) {
            desc.append(" at ").append(location);
        }
        
        String vessel = extractVesselName(event);
        if (vessel != null) {
            desc.append(" (").append(vessel).append(")");
        }
        
        return desc.toString();
    }

    private String getEquipmentEventDescription(String code) {
        if (code == null) return "Equipment event";
        switch (code) {
            case "LOAD": return "Container loaded";
            case "DISC": return "Container discharged";
            case "GTIN": return "Container gated in";
            case "GTOT": return "Container gated out";
            case "STUF": return "Container stuffed";
            case "STRP": return "Container stripped";
            case "PICK": return "Container picked up";
            case "DROP": return "Container dropped off";
            case "RSEA": return "Container resealed";
            case "RMVD": return "Container removed";
            case "INSP": return "Container inspected";
            default: return "Equipment event: " + code;
        }
    }

    private String getShipmentEventDescription(String code) {
        if (code == null) return "Shipment event";
        switch (code) {
            case "RECE": return "Shipment received";
            case "DRFT": return "Document drafted";
            case "PENA": return "Pending approval";
            case "PENU": return "Pending update";
            case "REJE": return "Document rejected";
            case "APPR": return "Document approved";
            case "ISSU": return "Document issued";
            case "SURR": return "Document surrendered";
            case "SUBM": return "Document submitted";
            case "VOID": return "Document voided";
            case "CONF": return "Shipment confirmed";
            case "REQS": return "Shipment requested";
            case "CMPL": return "Shipment completed";
            case "HOLD": return "Shipment on hold";
            case "RELS": return "Shipment released";
            default: return "Shipment event: " + code;
        }
    }

    private String getTransportEventDescription(String code) {
        if (code == null) return "Transport event";
        switch (code) {
            case "ARRI": return "Vessel arrived";
            case "DEPA": return "Vessel departed";
            default: return "Transport event: " + code;
        }
    }

    // ==================== HELPER METHODS ====================
    @SuppressWarnings("unchecked")
    private Object getNestedValue(Map<String, Object> map, String... keys) {
        Object current = map;
        for (String key : keys) {
            if (current instanceof Map) {
                current = ((Map<String, Object>) current).get(key);
            } else {
                return null;
            }
        }
        return current;
    }

    private Map<String, Object> convertToMap(Object obj) {
        Map<String, Object> map = new HashMap<>();
        map.put("raw", obj);
        return map;
    }

    private StandardizedTrackingData buildNoDataResponse(String trackingNumber) {
        return StandardizedTrackingData.builder()
                .trackingNumber(trackingNumber)
                .carrierCode(getCarrierCode())
                .dataAvailable(false)
                .fetchedAt(LocalDateTime.now())
                .build();
    }

    @Override
    public int getRecommendedPollingFrequencyHours() {
        return 8; // MSC polling meno frequente di Maersk
    }
}