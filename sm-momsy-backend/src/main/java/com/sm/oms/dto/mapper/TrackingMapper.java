// src/main/java/com/sm/oms/dto/mapper/TrackingMapper.java
package com.sm.oms.dto.mapper;

import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.domain.entity.TrackingLocation;
import com.sm.oms.dto.request.CreateTrackingRequest;
import com.sm.oms.dto.request.UpdateTrackingRequest;
import com.sm.oms.dto.response.LocationResponse;
import com.sm.oms.dto.response.PageResponse;
import com.sm.oms.dto.response.TrackingProgressResponse;
import com.sm.oms.dto.response.TrackingResponse;
import org.mapstruct.*;
import org.springframework.data.domain.Page;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Mapper(
    componentModel = "spring",
    unmappedTargetPolicy = ReportingPolicy.IGNORE,
    nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE,
    uses = {CarrierMapper.class, LocationMapper.class, PortMapper.class, GeoLocationMapper.class}
)
public interface TrackingMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "carrier", ignore = true)
    @Mapping(target = "trackingLocations", ignore = true)
    @Mapping(target = "events", ignore = true)
    @Mapping(target = "alerts", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "lifecycleState", constant = "CREATED")
    @Mapping(target = "systemState", constant = "TRACKING_ACTIVE")
    @Mapping(target = "failedPollAttempts", constant = "0")
    @Mapping(target = "delayDays", constant = "0")
    @Mapping(target = "carrierIntegrationPending", constant = "true")
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "deletedAt", ignore = true)
    @Mapping(target = "expiresAt", ignore = true)
    @Mapping(target = "originPortEntity", ignore = true)
    @Mapping(target = "destinationPortEntity", ignore = true)
    @Mapping(target = "currentLocationEntity", ignore = true)
    @Mapping(target = "containerLoadDatetime", source = "containerLoadDatetime")
    TrackingContainer toEntity(CreateTrackingRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "trackingNumber", ignore = true)
    @Mapping(target = "carrier", ignore = true)
    @Mapping(target = "trackingLocations", ignore = true)
    @Mapping(target = "events", ignore = true)
    @Mapping(target = "alerts", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "deletedAt", ignore = true)
    @Mapping(target = "expiresAt", ignore = true)
    @Mapping(target = "failedPollAttempts", ignore = true)
    @Mapping(target = "carrierIntegrationPending", ignore = true)
    @Mapping(target = "originPortEntity", ignore = true)
    @Mapping(target = "destinationPortEntity", ignore = true)
    @Mapping(target = "currentLocationEntity", ignore = true) 
    @Mapping(target = "containerLoadDatetime", source = "containerLoadDatetime")
    void updateEntityFromRequest(UpdateTrackingRequest request, @MappingTarget TrackingContainer tracking);

    @Mapping(target = "carrier", source = "carrier")
    @Mapping(target = "locations", expression = "java(mapTrackingLocations(tracking))")
    @Mapping(target = "createdBy", source = "createdBy.id")
    @Mapping(target = "unresolvedAlertsCount", ignore = true)
    @Mapping(target = "containerLoadDatetime", source = "containerLoadDatetime")
    @Mapping(target = "originPort", source = "originPortEntity")
    @Mapping(target = "destinationPort", source = "destinationPortEntity")
    @Mapping(target = "currentLocationEntity", source = "currentLocationEntity")
    @Mapping(target = "currentLocationDescription", source = "currentLocation")
    @Mapping(target = "progress", expression = "java(mapProgress(tracking))")
    TrackingResponse toResponse(TrackingContainer tracking);

    List<TrackingResponse> toResponseList(List<TrackingContainer> trackings);

    default PageResponse<TrackingResponse> toPageResponse(Page<TrackingContainer> page) {
        return PageResponse.<TrackingResponse>builder()
            .content(toResponseList(page.getContent()))
            .pageNumber(page.getNumber())
            .pageSize(page.getSize())
            .totalElements(page.getTotalElements())
            .totalPages(page.getTotalPages())
            .first(page.isFirst())
            .last(page.isLast())
            .empty(page.isEmpty())
            .build();
    }

    default List<LocationResponse> mapTrackingLocations(TrackingContainer tracking) {
        if (tracking.getTrackingLocations() == null || tracking.getTrackingLocations().isEmpty()) {
            return new ArrayList<>();
        }

        return tracking.getTrackingLocations().stream()
            .map(TrackingLocation::getLocation)
            .map(location -> {
                if (location == null) {
                    return null;
                }
                return LocationResponse.builder()
                    .id(location.getId())
                    .code(location.getCode())
                    .name(location.getName())
                    .country(location.getCountry())
                    .isActive(location.getIsActive())
                    .build();
            })
            .collect(Collectors.toList());
    }
    
    default TrackingProgressResponse mapProgress(TrackingContainer tracking) {
        if (tracking.getProgress() == null) {
            return null;
        }
        
        try {
            ObjectMapper mapper = new ObjectMapper();
            mapper.registerModule(new JavaTimeModule());
            
            // Convert Map to JSON string and back to TrackingProgressResponse
            String json = mapper.writeValueAsString(tracking.getProgress());
            return mapper.readValue(json, TrackingProgressResponse.class);
        } catch (Exception e) {
            // Fallback: return null if can't deserialize
            return null;
        }
    }
}