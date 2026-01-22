package com.sm.oms.dto.mapper;

import com.sm.oms.domain.entity.Location;
import com.sm.oms.domain.entity.User;
import com.sm.oms.domain.entity.UserLocation;
import com.sm.oms.dto.request.UserCreateRequest;
import com.sm.oms.dto.request.UserUpdateRequest;
import com.sm.oms.dto.response.LocationResponse;
import com.sm.oms.dto.response.PageResponse;
import com.sm.oms.dto.response.UserResponse;
import org.mapstruct.*;
import org.springframework.data.domain.Page;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Mapper(
    componentModel = "spring",
    unmappedTargetPolicy = ReportingPolicy.IGNORE,
    nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE,
    uses = {LocationMapper.class}
)
public interface UserMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "passwordHash", ignore = true)
    @Mapping(target = "primaryLocation", ignore = true) // Set manually in service
    @Mapping(target = "userLocations", ignore = true) // Set manually in service
    @Mapping(target = "failedAttempts", constant = "0")
    @Mapping(target = "lockedUntil", ignore = true)
    @Mapping(target = "lastLogin", ignore = true)
    @Mapping(target = "lastLoginIp", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "lastPasswordChange", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "updatedBy", ignore = true)
    @Mapping(target = "deletedAt", ignore = true)
    User toEntity(UserCreateRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "passwordHash", ignore = true)
    @Mapping(target = "primaryLocation", ignore = true) // Set manually in service
    @Mapping(target = "userLocations", ignore = true) // Set manually in service
    @Mapping(target = "failedAttempts", ignore = true)
    @Mapping(target = "lockedUntil", ignore = true)
    @Mapping(target = "lastLogin", ignore = true)
    @Mapping(target = "lastLoginIp", ignore = true)
    @Mapping(target = "createdAt", ignore = true)
    @Mapping(target = "createdBy", ignore = true)
    @Mapping(target = "lastPasswordChange", ignore = true)
    @Mapping(target = "updatedAt", ignore = true)
    @Mapping(target = "updatedBy", ignore = true)
    @Mapping(target = "deletedAt", ignore = true)
    void updateEntityFromRequest(UserUpdateRequest request, @MappingTarget User user);

    @Mapping(target = "primaryLocation", source = "primaryLocation")
    @Mapping(target = "locations", expression = "java(mapUserLocations(user))")
    UserResponse toResponse(User user); // THIS LINE WILL NOW COMPILE

    List<UserResponse> toResponseList(List<User> users);

    default PageResponse<UserResponse> toPageResponse(Page<User> page) {
        return PageResponse.<UserResponse>builder()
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

    // Custom mapping method for user locations
    // This is a default method and must be self-contained (cannot use injected LocationMapper)
    default List<LocationResponse> mapUserLocations(User user) {
        if (user.getUserLocations() == null || user.getUserLocations().isEmpty()) {
            return new ArrayList<>();
        }
        
        return user.getUserLocations().stream()
                .map(UserLocation::getLocation)
                .map(location -> { // Manually map Location to LocationResponse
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

}