// src/main/java/com/sm/oms/service/helper/TrackingStateTransitionHelper.java
package com.sm.oms.service.helper;

import com.sm.oms.domain.entity.GeoLocation;
import com.sm.oms.domain.entity.Port;
import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.domain.entity.TrackingEvent;
import com.sm.oms.domain.entity.enums.EventType;
import com.sm.oms.domain.entity.enums.LifecycleState;
import com.sm.oms.domain.entity.enums.SystemState;
import com.sm.oms.domain.repository.TrackingEventRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Component
@RequiredArgsConstructor
public class TrackingStateTransitionHelper {

    private final TrackingEventRepository eventRepository;
    private final TrackingLocationHelper locationHelper;

    private static final Map<LifecycleState, Set<LifecycleState>> VALID_TRANSITIONS = new HashMap<>();

    static {
        VALID_TRANSITIONS.put(LifecycleState.CREATED, Set.of(
            LifecycleState.PENDING_DATA,
            LifecycleState.BOOKING_CONFIRMED,
            LifecycleState.CARRIER_UNAVAILABLE,
            LifecycleState.CANCELLED
        ));

        VALID_TRANSITIONS.put(LifecycleState.PENDING_DATA, Set.of(
            LifecycleState.BOOKING_CONFIRMED,
            LifecycleState.CARRIER_UNAVAILABLE,
            LifecycleState.CANCELLED
        ));

        VALID_TRANSITIONS.put(LifecycleState.CARRIER_UNAVAILABLE, Set.of(
            LifecycleState.PENDING_DATA,
            LifecycleState.CANCELLED
        ));

        VALID_TRANSITIONS.put(LifecycleState.BOOKING_CONFIRMED, Set.of(
            LifecycleState.LOADED,
            LifecycleState.CANCELLED
        ));

        VALID_TRANSITIONS.put(LifecycleState.LOADED, Set.of(
            LifecycleState.DEPARTED,
            LifecycleState.CANCELLED
        ));

        VALID_TRANSITIONS.put(LifecycleState.DEPARTED, Set.of(
            LifecycleState.IN_TRANSIT,
            LifecycleState.CANCELLED
        ));

        VALID_TRANSITIONS.put(LifecycleState.IN_TRANSIT, Set.of(
            LifecycleState.ARRIVED_AT_PORT,
            LifecycleState.CANCELLED
        ));

        VALID_TRANSITIONS.put(LifecycleState.ARRIVED_AT_PORT, Set.of(
            LifecycleState.CUSTOMS_CLEARANCE,
            LifecycleState.OUT_FOR_DELIVERY,
            LifecycleState.CANCELLED
        ));

        VALID_TRANSITIONS.put(LifecycleState.CUSTOMS_CLEARANCE, Set.of(
            LifecycleState.OUT_FOR_DELIVERY,
            LifecycleState.CANCELLED
        ));

        VALID_TRANSITIONS.put(LifecycleState.OUT_FOR_DELIVERY, Set.of(
            LifecycleState.DELIVERED,
            LifecycleState.CANCELLED
        ));

        VALID_TRANSITIONS.put(LifecycleState.DELIVERED, Set.of());
        VALID_TRANSITIONS.put(LifecycleState.CANCELLED, Set.of());
        VALID_TRANSITIONS.put(LifecycleState.LOST, Set.of());
    }

    /**
     * ✅ Determine lifecycle state based on current location
     */
    public LifecycleState determineLifecycleStateByLocation(
        LifecycleState suggested,
        boolean atOrigin,
        boolean atDestination,
        LifecycleState currentState
    ) {
        // States that can ONLY be set at origin
        if (suggested == LifecycleState.LOADED || suggested == LifecycleState.DEPARTED) {
            if (atOrigin) {
                return suggested;
            } else {
                log.debug("⚠️ Cannot set {} - not at origin port", suggested);
                return LifecycleState.IN_TRANSIT;
            }
        }

        // States that can ONLY be set at destination
        if (suggested == LifecycleState.ARRIVED_AT_PORT ||
            suggested == LifecycleState.CUSTOMS_CLEARANCE ||
            suggested == LifecycleState.OUT_FOR_DELIVERY ||
            suggested == LifecycleState.DELIVERED) {

            if (atDestination) {
                return suggested;
            } else {
                log.debug("⚠️ Cannot set {} - not at destination port", suggested);

                if (currentState.ordinal() >= LifecycleState.DEPARTED.ordinal()) {
                    return LifecycleState.IN_TRANSIT;
                }
                return currentState;
            }
        }

        // IN_TRANSIT: can be set anywhere between origin and destination
        if (suggested == LifecycleState.IN_TRANSIT) {
            if (!atOrigin) {
                return LifecycleState.IN_TRANSIT;
            }
            return currentState;
        }

        // Special states can be set anytime
        if (suggested == LifecycleState.CANCELLED ||
            suggested == LifecycleState.LOST ||
            suggested == LifecycleState.PENDING_DATA ||
            suggested == LifecycleState.CARRIER_UNAVAILABLE ||
            suggested == LifecycleState.BOOKING_CONFIRMED) {
            return suggested;
        }

        return currentState;
    }

    /**
     * ✅ Transition to new state with validation
     */
    public void transitionToState(TrackingContainer tracking, LifecycleState newState) {
        LifecycleState oldState = tracking.getLifecycleState();

        if (oldState == newState) {
            return;
        }

        if (!isValidTransition(oldState, newState)) {
            log.warn("⚠️ Invalid state transition: {} -> {}", oldState, newState);
            return;
        }

        // Create state change event
        TrackingEvent stateChangeEvent = new TrackingEvent();
        stateChangeEvent.setTracking(tracking);
        stateChangeEvent.setEventType(mapStateToEventType(newState));
        stateChangeEvent.setEventTimestamp(LocalDateTime.now());
        stateChangeEvent.setDescription(
            String.format("State changed: %s → %s",
                formatStateName(oldState),
                formatStateName(newState))
        );

        eventRepository.save(stateChangeEvent);

        tracking.setLifecycleState(newState);

        // Auto-set TRACKING_COMPLETED when terminal state reached
        if (newState == LifecycleState.DELIVERED ||
            newState == LifecycleState.CANCELLED ||
            newState == LifecycleState.LOST) {

            tracking.setSystemState(SystemState.TRACKING_COMPLETED);
            tracking.setCompletedAt(LocalDateTime.now());
            log.info("✅ Tracking auto-completed: {}", tracking.getTrackingNumber());
        }
    }

    /**
     * ✅ Check if transition is valid
     */
    public boolean isValidTransition(LifecycleState from, LifecycleState to) {
        Set<LifecycleState> allowedStates = VALID_TRANSITIONS.get(from);
        return allowedStates != null && allowedStates.contains(to);
    }

    /**
     * ✅ Map state to event type
     */
    private EventType mapStateToEventType(LifecycleState state) {
        switch (state) {
            case LOADED: return EventType.LOADED;
            case DEPARTED: return EventType.DEPARTED;
            case IN_TRANSIT: return EventType.IN_TRANSIT;
            case ARRIVED_AT_PORT: return EventType.ARRIVED_PORT;
            case CUSTOMS_CLEARANCE: return EventType.IN_CUSTOMS;
            case OUT_FOR_DELIVERY: return EventType.OUT_FOR_DELIVERY;
            case DELIVERED: return EventType.DELIVERED;
            default: return EventType.UNKNOWN;
        }
    }

    /**
     * ✅ Format state name for display
     */
    public String formatStateName(LifecycleState state) {
        if (state == null) return "Unknown";

        return Arrays.stream(state.name().split("_"))
            .map(word -> word.charAt(0) + word.substring(1).toLowerCase())
            .collect(Collectors.joining(" "));
    }
}