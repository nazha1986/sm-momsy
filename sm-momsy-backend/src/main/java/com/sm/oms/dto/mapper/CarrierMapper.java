// src/main/java/com/sm/oms/dto/mapper/CarrierMapper.java
package com.sm.oms.dto.mapper;

import com.sm.oms.domain.entity.Carrier;
import com.sm.oms.dto.response.CarrierResponse;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;

import java.util.List;

@Mapper(
    componentModel = "spring",
    unmappedTargetPolicy = ReportingPolicy.IGNORE
)
public interface CarrierMapper {
    
    CarrierResponse toResponse(Carrier carrier);
    
    List<CarrierResponse> toResponseList(List<Carrier> carriers);
}
