package com.sm.oms.dto.response;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Data;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class NominatimResponse {
	@JsonProperty("place_id")
	private Long placeId;

	@JsonProperty("lat")
	private String lat;

	@JsonProperty("lon")
	private String lon;

	@JsonProperty("display_name")
	private String displayName;

	@JsonProperty("name")
	private String name;

	@JsonProperty("address")
	private NominatimAddress address;

	@JsonProperty("boundingbox")
	private List<String> boundingbox;
}
