package com.sm.oms.dto.mapper;

import com.sm.oms.domain.entity.Location;
import com.sm.oms.dto.response.LocationResponse;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;

import java.util.List;

@Mapper(
    componentModel = "spring",
    unmappedTargetPolicy = ReportingPolicy.IGNORE
)
public interface LocationMapper {
    
    LocationResponse toResponse(Location location);
    
    List<LocationResponse> toResponseList(List<Location> locations);
}