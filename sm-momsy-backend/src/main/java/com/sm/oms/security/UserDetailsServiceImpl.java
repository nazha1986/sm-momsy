// src/main/java/com/sm/oms/security/UserDetailsServiceImpl.java
// src/main/java/com/sm/oms/security/UserDetailsServiceImpl.java
package com.sm.oms.security;

import com.sm.oms.domain.entity.User;
import com.sm.oms.domain.repository.UserRepository;
import com.sm.oms.exception.ErrorCode;
import com.sm.oms.exception.custom.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserDetailsServiceImpl implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + email));

        validateUserStatus(user);

        return new CustomUserDetails(user);
    }

    @Transactional(readOnly = true)
    public UserDetails loadUserById(UUID userId) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.USER_NOT_FOUND,
                "User not found with id: " + userId
            ));

        validateUserStatus(user);

        return new CustomUserDetails(user);
    }

    private void validateUserStatus(User user) {
        if (user.isLocked()) {
            throw new LockedException("Account is locked until: " + user.getLockedUntil());
        }
        if (!user.isActive()) {
            throw new LockedException("Account is disabled");
        }
    }
}