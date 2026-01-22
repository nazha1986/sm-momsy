// src/main/java/com/sm/oms/domain/repository/PasswordResetTokenRepository.java
package com.sm.oms.domain.repository;

import com.sm.oms.domain.entity.PasswordResetToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, UUID> {

    Optional<PasswordResetToken> findByEmailAndOtpVerifiedFalseAndUsedFalse(String email);

    Optional<PasswordResetToken> findByResetTokenAndUsedFalse(String resetToken);

    @Query("SELECT COUNT(p) FROM PasswordResetToken p WHERE p.email = :email AND p.createdAt > :since")
    long countRecentAttemptsByEmail(@Param("email") String email, @Param("since") LocalDateTime since);

    @Query("SELECT p FROM PasswordResetToken p WHERE p.email = :email AND p.otpVerified = false AND p.used = false ORDER BY p.createdAt DESC")
    List<PasswordResetToken> findPendingTokensByEmail(@Param("email") String email);

    @Modifying
    @Query("DELETE FROM PasswordResetToken p WHERE p.expiresAt < :now")
    int deleteExpiredTokens(@Param("now") LocalDateTime now);

    @Modifying
    @Query("UPDATE PasswordResetToken p SET p.used = true WHERE p.email = :email AND p.used = false")
    int invalidateAllTokensForEmail(@Param("email") String email);
}