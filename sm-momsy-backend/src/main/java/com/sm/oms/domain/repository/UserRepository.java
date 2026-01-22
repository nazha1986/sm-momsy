// src/main/java/com/sm/oms/domain/repository/UserRepository.java
package com.sm.oms.domain.repository;

import com.sm.oms.domain.entity.User;
import com.sm.oms.domain.entity.enums.UserRole;
import com.sm.oms.domain.entity.enums.UserStatus;
import com.sm.oms.domain.repository.custom.UserRepositoryCustom;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID>, UserRepositoryCustom {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    @Query("SELECT COUNT(u) FROM User u WHERE u.role = :role AND u.status = 'ACTIVE' AND u.deletedAt IS NULL")
    long countByRoleAndActiveStatus(@Param("role") UserRole role);

    @Query("SELECT COUNT(u) FROM User u WHERE u.status = 'ACTIVE' AND u.deletedAt IS NULL")
    long countActiveUsers();

    @Query("SELECT COUNT(u) FROM User u WHERE u.lastLogin > :since AND u.deletedAt IS NULL")
    long countUsersLoggedInSince(@Param("since") LocalDateTime since);

    @Query("SELECT COUNT(u) FROM User u WHERE (u.lastLogin IS NULL OR u.lastLogin < :threshold) AND u.deletedAt IS NULL")
    long countInactiveUsersSince(@Param("threshold") LocalDateTime threshold);

    @Query("SELECT COUNT(u) FROM User u WHERE u.failedAttempts > 0 AND u.deletedAt IS NULL")
    long countUsersWithFailedAttempts();

    @Query("SELECT u FROM User u WHERE u.status = :status AND u.deletedAt IS NULL")
    Page<User> findByStatus(@Param("status") UserStatus status, Pageable pageable);

    @Query("SELECT u FROM User u WHERE u.role = :role AND u.deletedAt IS NULL")
    Page<User> findByRole(@Param("role") UserRole role, Pageable pageable);

    @Query("SELECT DISTINCT u FROM User u " +
           "JOIN u.userLocations ul " +
           "WHERE ul.location.id = :locationId AND u.deletedAt IS NULL")
    Page<User> findByLocationId(@Param("locationId") UUID locationId, Pageable pageable);

    @Query("SELECT u FROM User u " +
           "WHERE (LOWER(u.firstName) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "OR LOWER(u.lastName) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "AND u.deletedAt IS NULL")
    Page<User> searchUsers(@Param("search") String search, Pageable pageable);
}