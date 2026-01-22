// src/main/java/com/sm/oms/dto/mapper/GeoLocationMapper.java
package com.sm.oms.dto.mapper;

import com.sm.oms.domain.entity.GeoLocation;
import com.sm.oms.dto.response.GeoLocationResponse;
import org.mapstruct.*;

import java.util.List;

@Mapper(
    componentModel = "spring",
    unmappedTargetPolicy = ReportingPolicy.IGNORE
)
public interface GeoLocationMapper {
    
    GeoLocationResponse toResponse(GeoLocation geoLocation);
    
    List<GeoLocationResponse> toResponseList(List<GeoLocation> geoLocations);
}