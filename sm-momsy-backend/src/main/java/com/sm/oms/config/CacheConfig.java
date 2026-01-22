// src/main/java/com/sm/oms/config/CacheConfig.java
package com.sm.oms.config;

import com.sm.oms.util.Constants;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

@Configuration
@EnableCaching
@EnableScheduling
public class CacheConfig {

    @CacheEvict(
            value = {
                    Constants.CACHE_USERS,
                    Constants.CACHE_USER_PERMISSIONS,
                    Constants.CACHE_USER_STATS
            },
            allEntries = true
    )
    @Scheduled(fixedRateString = "${cache.eviction.interval:3600000}") // 1 hour
    public void evictAllCaches() {
        // Scheduled cache eviction
    }
}