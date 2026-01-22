// CarrierAdapterFactory.java
package com.sm.oms.integration.carrier;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Factory pattern to get the appropriate carrier adapter
 */
@Slf4j
@Component
public class CarrierAdapterFactory {
    
    private final Map<String, CarrierAdapter> adapters = new HashMap<>();
    
    /**
     * Constructor injection of all CarrierAdapter implementations
     * Spring will automatically inject all beans implementing CarrierAdapter
     */
    public CarrierAdapterFactory(List<CarrierAdapter> adapterList) {
        for (CarrierAdapter adapter : adapterList) {
            adapters.put(adapter.getCarrierCode(), adapter);
            log.info("Registered carrier adapter for: {}", adapter.getCarrierCode());
        }
    }
    
    /**
     * Get adapter for specific carrier code
     * 
     * @param carrierCode Carrier code (e.g., "MAEU", "MSCU")
     * @return CarrierAdapter implementation
     * @throws UnsupportedOperationException if no adapter found
     */
    public CarrierAdapter getAdapter(String carrierCode) {
        CarrierAdapter adapter = adapters.get(carrierCode);
        
        if (adapter == null) {
            log.error("No adapter found for carrier: {}", carrierCode);
            throw new UnsupportedOperationException(
                "No adapter available for carrier: " + carrierCode
            );
        }
        
        return adapter;
    }
    
    /**
     * Check if adapter exists for carrier
     */
    public boolean hasAdapter(String carrierCode) {
        return adapters.containsKey(carrierCode);
    }
    
    /**
     * Get all registered carrier codes
     */
    public java.util.Set<String> getRegisteredCarriers() {
        return adapters.keySet();
    }
}