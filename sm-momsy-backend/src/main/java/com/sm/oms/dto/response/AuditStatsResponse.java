package com.sm.oms.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import com.sm.oms.domain.entity.enums.AuditActionType;
import com.sm.oms.domain.entity.enums.AuditCriticality;
import com.sm.oms.domain.entity.enums.AuditResourceType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Audit statistics response")
public class AuditStatsResponse {

    // ============================================
    // WIDGET 1: OVERVIEW STATISTICS
    // ============================================
    
    @Schema(description = "Total audit logs count")
    private Long totalAuditLogs;
    
    @Schema(description = "Audit logs in last 24 hours")
    private Long last24Hours;
    
    @Schema(description = "Audit logs in last 7 days")
    private Long last7Days;
    
    @Schema(description = "Audit logs in last 30 days")
    private Long last30Days;
    
    @Schema(description = "Critical actions in last 7 days")
    private Long criticalActionsLast7Days;
    
    @Schema(description = "Failed operations in last 7 days")
    private Long failedOperationsLast7Days;

    // ============================================
    // WIDGET 2: ACTIONS BREAKDOWN BY TYPE
    // ============================================
    
    @Schema(description = "Breakdown of actions by type (last 30 days)")
    private List<ActionBreakdown> actionBreakdown;
    
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @Schema(description = "Action type breakdown")
    public static class ActionBreakdown {
        @Schema(description = "Action type", example = "CREATE")
        private AuditActionType action;
        
        @Schema(description = "Count of this action", example = "150")
        private Long count;
        
        @Schema(description = "Percentage of total", example = "25.5")
        private Double percentage;
    }

    // ============================================
    // WIDGET 3: RESOURCE ACTIVITY
    // ============================================
    
    @Schema(description = "Activity by resource type (last 30 days)")
    private List<ResourceActivity> resourceActivity;
    
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @Schema(description = "Resource activity breakdown")
    public static class ResourceActivity {
        @Schema(description = "Resource type", example = "USERS")
        private AuditResourceType resourceType;
        
        @Schema(description = "Total operations", example = "245")
        private Long totalOperations;
        
        @Schema(description = "Create operations", example = "45")
        private Long createCount;
        
        @Schema(description = "Update operations", example = "120")
        private Long updateCount;
        
        @Schema(description = "Delete operations", example = "15")
        private Long deleteCount;
        
        @Schema(description = "Other operations", example = "65")
        private Long otherCount;
    }

    // ============================================
    // WIDGET 4: CRITICALITY & SECURITY
    // ============================================
    
    @Schema(description = "Breakdown by criticality level (last 30 days)")
    private List<CriticalityBreakdown> criticalityBreakdown;
    
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @Schema(description = "Criticality level breakdown")
    public static class CriticalityBreakdown {
        @Schema(description = "Criticality level", example = "HIGH")
        private AuditCriticality criticality;
        
        @Schema(description = "Count", example = "89")
        private Long count;
        
        @Schema(description = "Percentage", example = "18.5")
        private Double percentage;
    }
    
    @Schema(description = "Most active users (last 30 days)")
    private List<UserActivity> mostActiveUsers;
    
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @Schema(description = "User activity")
    public static class UserActivity {
        @Schema(description = "User full name", example = "Ahmad Nazha")
        private String userName;
        
        @Schema(description = "User email", example = "ahmad@sm.com")
        private String userEmail;
        
        @Schema(description = "Total actions", example = "156")
        private Long actionCount;
        
        @Schema(description = "Last action timestamp")
        private LocalDateTime lastAction;
    }

    // ============================================
    // ADDITIONAL INSIGHTS
    // ============================================
    
    @Schema(description = "Recent critical actions (last 10)")
    private List<RecentAction> recentCriticalActions;
    
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @Schema(description = "Recent action summary")
    public static class RecentAction {
        @Schema(description = "Action type")
        private AuditActionType action;
        
        @Schema(description = "Resource type")
        private AuditResourceType resourceType;
        
        @Schema(description = "Message", example = "User Admin deleted user account 123...")
        private String message;
        
        @Schema(description = "User who performed action")
        private String userName;
        
        @Schema(description = "Timestamp")
        private LocalDateTime timestamp;
        
        @Schema(description = "Criticality")
        private AuditCriticality criticality;
    }
    
    @Schema(description = "Peak activity hours (0-23)")
    private Map<Integer, Long> activityByHour;
    
    @Schema(description = "Timestamp when stats were generated")
    private LocalDateTime generatedAt;
}