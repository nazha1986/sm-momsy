package com.sm.oms.dto.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Data;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class NominatimAddress {
	@JsonProperty("town")
	private String town;

	@JsonProperty("city")
	private String city;

	@JsonProperty("municipality")
	private String municipality;

	@JsonProperty("county")
	private String county;

	@JsonProperty("state")
	private String state;

	@JsonProperty("postcode")
	private String postcode;

	@JsonProperty("country")
	private String country;

	@JsonProperty("country_code")
	private String countryCode;
}