package com.sm.oms.controller;

import io.swagger.v3.oas.annotations.Hidden;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.sm.oms.config.ApplicationProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@Slf4j
@RestController
@RequestMapping("/api/v1/admin/cache")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Hidden
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Cache Management", description = "Redis cache management endpoints (Admin only)")
public class CacheManagementController {

    private final RedisTemplate<String, Object> redisTemplate;
    private final ApplicationProperties applicationProperties;

    @GetMapping("/keys")
    @Operation(summary = "Get all cache keys", description = "Retrieve all Redis cache keys with the app prefix")
    public ResponseEntity<Map<String, Object>> getAllKeys() {
        String pattern = applicationProperties.getRedis().getKeyPrefix() + "*";
        Set<String> keys = redisTemplate.keys(pattern);
        
        Map<String, Object> response = new HashMap<>();
        response.put("pattern", pattern);
        response.put("count", keys != null ? keys.size() : 0);
        response.put("keys", keys != null ? new ArrayList<>(keys) : Collections.emptyList());
        
        return ResponseEntity.ok(response);
    }

    @GetMapping("/stats")
    @Operation(summary = "Get cache statistics", description = "Get statistics about cache usage")
    public ResponseEntity<Map<String, Object>> getCacheStats() {
        String pattern = applicationProperties.getRedis().getKeyPrefix() + "*";
        Set<String> keys = redisTemplate.keys(pattern);
        
        Map<String, Long> cacheBreakdown = new HashMap<>();
        if (keys != null) {
            for (String key : keys) {
                String cacheName = extractCacheName(key);
                cacheBreakdown.put(cacheName, cacheBreakdown.getOrDefault(cacheName, 0L) + 1);
            }
        }
        
        Map<String, Object> response = new HashMap<>();
        response.put("totalKeys", keys != null ? keys.size() : 0);
        response.put("breakdown", cacheBreakdown);
        response.put("prefix", applicationProperties.getRedis().getKeyPrefix());
        
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/clear")
    @Operation(summary = "Clear all cache", description = "Delete all Redis cache keys with the app prefix")
    public ResponseEntity<Map<String, Object>> clearAllCache() {
        String pattern = applicationProperties.getRedis().getKeyPrefix() + "*";
        Set<String> keys = redisTemplate.keys(pattern);
        
        long deletedCount = 0;
        if (keys != null && !keys.isEmpty()) {
            deletedCount = redisTemplate.delete(keys);
        }
        
        log.info("Cleared {} cache keys", deletedCount);
        
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Cache cleared successfully");
        response.put("deletedKeys", deletedCount);
        
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/clear/{cacheName}")
    @Operation(summary = "Clear specific cache", description = "Delete all keys for a specific cache name")
    public ResponseEntity<Map<String, Object>> clearSpecificCache(@PathVariable String cacheName) {
        String pattern = applicationProperties.getRedis().getKeyPrefix() + cacheName + "*";
        Set<String> keys = redisTemplate.keys(pattern);
        
        long deletedCount = 0;
        if (keys != null && !keys.isEmpty()) {
            deletedCount = redisTemplate.delete(keys);
        }
        
        log.info("Cleared {} keys for cache: {}", deletedCount, cacheName);
        
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Cache cleared successfully");
        response.put("cacheName", cacheName);
        response.put("deletedKeys", deletedCount);
        
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/key/{key}")
    @Operation(summary = "Delete specific key", description = "Delete a specific cache key")
    public ResponseEntity<Map<String, Object>> deleteSpecificKey(@PathVariable String key) {
        String fullKey = applicationProperties.getRedis().getKeyPrefix() + key;
        Boolean deleted = redisTemplate.delete(fullKey);
        
        log.info("Deleted cache key: {} - Result: {}", fullKey, deleted);
        
        Map<String, Object> response = new HashMap<>();
        response.put("message", deleted ? "Key deleted successfully" : "Key not found");
        response.put("key", key);
        response.put("deleted", deleted);
        
        return ResponseEntity.ok(response);
    }

    private String extractCacheName(String key) {
        String prefix = applicationProperties.getRedis().getKeyPrefix();
        if (key.startsWith(prefix)) {
            String withoutPrefix = key.substring(prefix.length());
            int colonIndex = withoutPrefix.indexOf("::");
            if (colonIndex > 0) {
                return withoutPrefix.substring(0, colonIndex);
            }
            return withoutPrefix;
        }
        return "unknown";
    }
}