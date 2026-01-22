// src/main/java/com/sm/oms/domain/repository/custom/AuditLogRepositoryCustomImpl.java
package com.sm.oms.domain.repository.custom;

import com.querydsl.core.BooleanBuilder;
import com.querydsl.core.types.Order;
import com.querydsl.core.types.OrderSpecifier;
import com.querydsl.core.types.dsl.PathBuilder;
import com.querydsl.jpa.impl.JPAQuery;
import com.querydsl.jpa.impl.JPAQueryFactory;
import com.sm.oms.domain.entity.AuditLog;
import com.sm.oms.domain.entity.QAuditLog;
import com.sm.oms.domain.entity.enums.AuditActionType;
import com.sm.oms.domain.entity.enums.AuditCriticality;
import com.sm.oms.domain.entity.enums.AuditResourceType;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;
import org.springframework.util.CollectionUtils;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Repository
@RequiredArgsConstructor
public class AuditLogRepositoryCustomImpl implements AuditLogRepositoryCustom {

    private final EntityManager entityManager;

    @Override
    public Page<AuditLog> findByFilters(
        String search,
        UUID userId,
        UUID locationId,
        AuditActionType action,
        List<AuditActionType> actions,
        AuditCriticality criticality,
        List<AuditCriticality> criticalities,
        AuditResourceType resourceType,
        List<AuditResourceType> resourceTypes,
        String entityType,
        UUID entityId,
        String ipAddress,
        LocalDateTime dateFrom,
        LocalDateTime dateTo,
        Pageable pageable
    ) {
        JPAQueryFactory queryFactory = new JPAQueryFactory(entityManager);
        QAuditLog auditLog = QAuditLog.auditLog;

        BooleanBuilder whereClause = new BooleanBuilder();

        // Search filter (message, entity_type, request_url, changes_summary)
        if (StringUtils.hasText(search)) {
            BooleanBuilder searchPredicate = new BooleanBuilder();
            searchPredicate.or(auditLog.message.containsIgnoreCase(search))
                .or(auditLog.entityType.containsIgnoreCase(search))
                .or(auditLog.requestUrl.containsIgnoreCase(search))
                .or(auditLog.changesSummary.containsIgnoreCase(search));
            whereClause.and(searchPredicate);
        }

        // User filter
        if (userId != null) {
            whereClause.and(auditLog.user.id.eq(userId));
        }

        // Location filter
        if (locationId != null) {
            whereClause.and(auditLog.location.id.eq(locationId));
        }

        // Action filter (single)
        if (action != null) {
            whereClause.and(auditLog.action.eq(action));
        }

        // Actions filter (multiple)
        if (!CollectionUtils.isEmpty(actions)) {
            whereClause.and(auditLog.action.in(actions));
        }

        // Criticality filter (single)
        if (criticality != null) {
            whereClause.and(auditLog.criticality.eq(criticality));
        }

        // Criticalities filter (multiple)
        if (!CollectionUtils.isEmpty(criticalities)) {
            whereClause.and(auditLog.criticality.in(criticalities));
        }

        // Resource type filter (single)
        if (resourceType != null) {
            whereClause.and(auditLog.resourceType.eq(resourceType));
        }

        // Resource types filter (multiple)
        if (!CollectionUtils.isEmpty(resourceTypes)) {
            whereClause.and(auditLog.resourceType.in(resourceTypes));
        }

        // Entity type filter
        if (StringUtils.hasText(entityType)) {
            whereClause.and(auditLog.entityType.eq(entityType));
        }

        // Entity ID filter
        if (entityId != null) {
            whereClause.and(auditLog.entityId.eq(entityId));
        }

        // IP Address filter
        if (StringUtils.hasText(ipAddress)) {
            whereClause.and(auditLog.ipAddress.eq(ipAddress));
        }

        // Date range filter
        if (dateFrom != null) {
            whereClause.and(auditLog.createdAt.goe(dateFrom));
        }
        if (dateTo != null) {
            whereClause.and(auditLog.createdAt.loe(dateTo));
        }

        // Count query
        long total = queryFactory
            .select(auditLog.count())
            .from(auditLog)
            .where(whereClause)
            .fetchOne();

        // Data query with pagination and sorting
        JPAQuery<AuditLog> query = queryFactory
            .selectFrom(auditLog)
            .leftJoin(auditLog.user).fetchJoin()
            .leftJoin(auditLog.location).fetchJoin()
            .where(whereClause)
            .offset(pageable.getOffset())
            .limit(pageable.getPageSize());

        // Apply sorting
        for (Sort.Order order : pageable.getSort()) {
            PathBuilder<AuditLog> pathBuilder = new PathBuilder<>(AuditLog.class, "auditLog");
            @SuppressWarnings({"unchecked", "rawtypes"})
            OrderSpecifier<?> orderSpecifier = new OrderSpecifier(
                order.isAscending() ? Order.ASC : Order.DESC,
                pathBuilder.get(order.getProperty())
            );
            query.orderBy(orderSpecifier);
        }

        List<AuditLog> auditLogs = query.fetch();

        return new PageImpl<>(auditLogs, pageable, total);
    }
}