package com.sm.oms.dto.mapper;

import com.sm.oms.domain.entity.Port;
import com.sm.oms.dto.response.PortResponse;
import org.mapstruct.*;

import java.util.List;

@Mapper(
    componentModel = "spring",
    unmappedTargetPolicy = ReportingPolicy.IGNORE,
    nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE
)
public interface PortMapper {

    // I campi sono ora mappati direttamente dall'entità Port
    @Mapping(target = "regionNumber", source = "regionNumber")
    @Mapping(target = "regionName", source = "regionName")
    @Mapping(target = "countryCode", source = "countryCode")
    @Mapping(target = "countryName", source = "countryName")
    PortResponse toResponse(Port port);

    List<PortResponse> toResponseList(List<Port> ports);
}