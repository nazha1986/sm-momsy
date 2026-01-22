// src/main/java/com/sm/oms/dto/mapper/TrackingAlertMapper.java
package com.sm.oms.dto.mapper;

import com.sm.oms.domain.entity.TrackingAlert;
import com.sm.oms.dto.response.TrackingAlertResponse;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

import java.util.List;

@Mapper(
    componentModel = "spring",
    unmappedTargetPolicy = ReportingPolicy.IGNORE
)
public interface TrackingAlertMapper {
    
    @Mapping(target = "trackingId", source = "tracking.id")
    @Mapping(target = "resolvedBy", source = "resolvedBy.id")
    @Mapping(target = "isRead", ignore = true) // Set manually in service
    TrackingAlertResponse toResponse(TrackingAlert alert);
    
    List<TrackingAlertResponse> toResponseList(List<TrackingAlert> alerts);
}
