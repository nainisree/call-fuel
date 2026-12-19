package com.callfuel.repo;

import com.callfuel.domain.UserPushTokenEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserPushTokenRepository extends JpaRepository<UserPushTokenEntity, Long> {
    Optional<UserPushTokenEntity> findByToken(String token);
    List<UserPushTokenEntity> findByUserId(Long userId);
    void deleteByUserId(Long userId);
}
