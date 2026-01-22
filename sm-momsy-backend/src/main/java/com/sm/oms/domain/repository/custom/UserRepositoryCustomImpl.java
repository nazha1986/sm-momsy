// src/main/java/com/sm/oms/domain/repository/custom/UserRepositoryCustomImpl.java
package com.sm.oms.domain.repository.custom;

import com.querydsl.core.BooleanBuilder;
import com.querydsl.core.types.Order;
import com.querydsl.core.types.OrderSpecifier;
import com.querydsl.core.types.dsl.PathBuilder;
import com.querydsl.jpa.impl.JPAQuery;
import com.querydsl.jpa.impl.JPAQueryFactory;

import com.sm.oms.config.ApplicationProperties;
import com.sm.oms.domain.entity.QUser;
import com.sm.oms.domain.entity.QUserLocation;
import com.sm.oms.domain.entity.User;
import com.sm.oms.domain.entity.enums.UserRole;
import com.sm.oms.domain.entity.enums.UserStatus;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;
import org.springframework.util.CollectionUtils;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.UUID;

@Repository
@RequiredArgsConstructor
public class UserRepositoryCustomImpl implements UserRepositoryCustom {

    private final EntityManager entityManager;
    private final ApplicationProperties applicationProperties;

    @Override
    public Page<User> findByFilters(
            String search,
            UserRole role,
            UserStatus status,
            List<UUID> locationIds, // Modified to List<UUID>
            Pageable pageable) {

        JPAQueryFactory queryFactory = new JPAQueryFactory(entityManager);
        QUser user = QUser.user;
        QUserLocation userLocation = QUserLocation.userLocation;

        BooleanBuilder whereClause = new BooleanBuilder();
        whereClause.and(user.id.ne(applicationProperties.getSecurity().getSystemAdminUUID()));

        // Search filter (firstName, lastName, email)
        if (StringUtils.hasText(search)) {
            BooleanBuilder searchPredicate = new BooleanBuilder();
            searchPredicate.or(user.firstName.containsIgnoreCase(search))
                    .or(user.lastName.containsIgnoreCase(search))
                    .or(user.email.containsIgnoreCase(search));
            whereClause.and(searchPredicate);
        }

        // Role filter
        if (role != null) {
            whereClause.and(user.role.eq(role));
        }

        // Status filter
        if (status != null) {
            whereClause.and(user.status.eq(status));
        }

        // Location filter (join with user_locations table) - Modified logic for List<UUID>
        if (!CollectionUtils.isEmpty(locationIds)) {
            whereClause.and(
                user.id.in(
                    queryFactory.select(userLocation.user.id)
                        .from(userLocation)
                        // Filter by location IDs list
                        .where(userLocation.location.id.in(locationIds)) 
                )
            );
        }

        // Count query
        long total = queryFactory
            .select(user.count())
            .from(user)
            .where(whereClause)
            .fetchOne();

        // Data query with pagination and sorting
        JPAQuery<User> query = queryFactory
                .selectFrom(user)
                .leftJoin(user.userLocations, userLocation).fetchJoin()
                .leftJoin(user.primaryLocation).fetchJoin()
                .where(whereClause)
                .offset(pageable.getOffset())
                .limit(pageable.getPageSize());

        // Apply sorting
        for (Sort.Order order : pageable.getSort()) {
            PathBuilder<User> pathBuilder = new PathBuilder<>(User.class, "user");
            @SuppressWarnings({"unchecked", "rawtypes"})
            OrderSpecifier<?> orderSp = new OrderSpecifier(
                    order.isAscending() ? Order.ASC : Order.DESC,
                    pathBuilder.get(order.getProperty())
            );
            query.orderBy(orderSp);
        }

        List<User> users = query.fetch();

        return new PageImpl<>(users, pageable, total);
    }
}
