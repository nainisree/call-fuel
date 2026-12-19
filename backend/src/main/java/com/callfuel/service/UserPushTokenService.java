package com.callfuel.service;

import com.callfuel.api.ApiModels;
import com.callfuel.domain.UserEntity;
import com.callfuel.domain.UserPushTokenEntity;
import com.callfuel.repo.UserPushTokenRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class UserPushTokenService {
    private final UserPushTokenRepository tokens;

    public UserPushTokenService(UserPushTokenRepository tokens) {
        this.tokens = tokens;
    }

    @Transactional
    public void register(UserEntity user, ApiModels.PushTokenRequest request) {
        Instant now = Instant.now();
        UserPushTokenEntity entity = tokens.findByToken(request.token()).orElseGet(UserPushTokenEntity::new);
        if (entity.id == null) entity.createdAt = now;
        entity.user = user;
        entity.token = request.token();
        entity.platform = request.platform();
        entity.updatedAt = now;
        tokens.save(entity);
    }

    @Transactional
    public void removeAll(UserEntity user) {
        tokens.deleteByUserId(user.id);
    }

    @Transactional(readOnly = true)
    public List<String> tokensFor(Long userId) {
        return tokens.findByUserId(userId).stream().map(entity -> entity.token).toList();
    }
}
