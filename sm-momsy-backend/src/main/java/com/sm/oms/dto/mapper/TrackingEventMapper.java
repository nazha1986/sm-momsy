// src/main/java/com/sm/oms/dto/mapper/TrackingEventMapper.java
package com.sm.oms.dto.mapper;

import com.sm.oms.domain.entity.TrackingEvent;
import com.sm.oms.dto.response.TrackingEventResponse;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;

import java.util.List;

@Mapper(
    componentModel = "spring",
    unmappedTargetPolicy = ReportingPolicy.IGNORE
)
public interface TrackingEventMapper {
    
    TrackingEventResponse toResponse(TrackingEvent event);
    
    List<TrackingEventResponse> toResponseList(List<TrackingEvent> events);
}
