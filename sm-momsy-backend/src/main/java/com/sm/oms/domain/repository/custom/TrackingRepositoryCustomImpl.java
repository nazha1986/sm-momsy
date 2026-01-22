// src/main/java/com/sm/oms/domain/repository/custom/TrackingRepositoryCustomImpl.java
package com.sm.oms.domain.repository.custom;

import com.querydsl.core.BooleanBuilder;
import com.querydsl.core.types.Order;
import com.querydsl.core.types.OrderSpecifier;
import com.querydsl.core.types.dsl.PathBuilder;
import com.querydsl.jpa.impl.JPAQuery;
import com.querydsl.jpa.impl.JPAQueryFactory;
import com.sm.oms.domain.entity.QTrackingAlert;
import com.sm.oms.domain.entity.QTrackingContainer;
import com.sm.oms.domain.entity.QTrackingLocation;
import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.domain.entity.enums.LifecycleState;
import com.sm.oms.domain.entity.enums.SystemState;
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
public class TrackingRepositoryCustomImpl implements TrackingRepositoryCustom {

    private final EntityManager entityManager;

    @Override
    public Page<TrackingContainer> findByFilters(
        String search,
        UUID carrierId,
        SystemState systemState,
        LifecycleState lifecycleState,
        List<UUID> locationIds,
        LocalDateTime createdFrom,
        LocalDateTime createdTo,
        Boolean hasAlerts,
        Integer etaDays,
        Pageable pageable
    ) {
        JPAQueryFactory queryFactory = new JPAQueryFactory(entityManager);
        QTrackingContainer tracking = QTrackingContainer.trackingContainer;
        QTrackingLocation trackingLocation = QTrackingLocation.trackingLocation;
        QTrackingAlert trackingAlert = QTrackingAlert.trackingAlert;

        BooleanBuilder whereClause = new BooleanBuilder();

        // Search filter (tracking number, description, origin, destination)
        if (StringUtils.hasText(search)) {
            BooleanBuilder searchPredicate = new BooleanBuilder();
            searchPredicate.or(tracking.trackingNumber.containsIgnoreCase(search))
                .or(tracking.description.containsIgnoreCase(search))
                .or(tracking.originPortEntity.portName.containsIgnoreCase(search))
                .or(tracking.destinationPortEntity.portName.containsIgnoreCase(search));
            whereClause.and(searchPredicate);
        }

        // Carrier filter
        if (carrierId != null) {
            whereClause.and(tracking.carrier.id.eq(carrierId));
        }

        // System state filter
        if (systemState != null) {
            whereClause.and(tracking.systemState.eq(systemState));
        }

        // Lifecycle state filter
        if (lifecycleState != null) {
            whereClause.and(tracking.lifecycleState.eq(lifecycleState));
        }

        // Location filter
        if (!CollectionUtils.isEmpty(locationIds)) {
            whereClause.and(
                tracking.id.in(
                    queryFactory.select(trackingLocation.tracking.id)
                        .from(trackingLocation)
                        .where(trackingLocation.location.id.in(locationIds))
                )
            );
        }

        // Date range filter// Date range filter
        if (createdFrom != null) {
            whereClause.and(tracking.createdAt.goe(createdFrom));
        }
        if (createdTo != null) {
            whereClause.and(tracking.createdAt.loe(createdTo));
        }

        // Has alerts filter
        if (hasAlerts != null && hasAlerts) {
            whereClause.and(
                tracking.id.in(
                    queryFactory.select(trackingAlert.tracking.id)
                        .from(trackingAlert)
                        .where(trackingAlert.resolved.eq(false))
                )
            );
        }

        // ETA days filter
        if (etaDays != null && etaDays > 0) {
            LocalDateTime etaThreshold = LocalDateTime.now().plusDays(etaDays);
            whereClause.and(tracking.currentEta.between(LocalDateTime.now(), etaThreshold));
        }

        // Count query
        long total = queryFactory
            .select(tracking.count())
            .from(tracking)
            .where(whereClause)
            .fetchOne();

        // Data query with pagination and sorting
        JPAQuery<TrackingContainer> query = queryFactory
            .selectFrom(tracking)
            .leftJoin(tracking.carrier).fetchJoin()
            .leftJoin(tracking.trackingLocations, trackingLocation).fetchJoin()
            .where(whereClause)
            .offset(pageable.getOffset())
            .limit(pageable.getPageSize());

        // Apply sorting
        for (Sort.Order order : pageable.getSort()) {
            PathBuilder<TrackingContainer> pathBuilder = new PathBuilder<>(TrackingContainer.class, "trackingContainer");
            @SuppressWarnings({"unchecked", "rawtypes"})
            OrderSpecifier<?> orderSpecifier = new OrderSpecifier(
                order.isAscending() ? Order.ASC : Order.DESC,
                pathBuilder.get(order.getProperty())
            );
            query.orderBy(orderSpecifier);
        }

        List<TrackingContainer> trackings = query.fetch();
        return new PageImpl<>(trackings, pageable, total);
    }
}
