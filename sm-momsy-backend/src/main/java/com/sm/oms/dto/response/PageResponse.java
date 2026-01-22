// src/main/java/com/sm/oms/dto/response/PageResponse.java
package com.sm.oms.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Paginated response wrapper")
public class PageResponse<T> {

    @Schema(description = "List of items in current page")
    private List<T> content;

    @Schema(description = "Current page number (0-indexed)", example = "0")
    private Integer pageNumber;

    @Schema(description = "Page size", example = "20")
    private Integer pageSize;

    @Schema(description = "Total number of elements", example = "150")
    private Long totalElements;

    @Schema(description = "Total number of pages", example = "8")
    private Integer totalPages;

    @Schema(description = "Is this the first page", example = "true")
    private Boolean first;

    @Schema(description = "Is this the last page", example = "false")
    private Boolean last;

    @Schema(description = "Is the page empty", example = "false")
    private Boolean empty;
}