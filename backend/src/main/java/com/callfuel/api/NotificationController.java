package com.callfuel.api;

import com.callfuel.domain.UserEntity;
import com.callfuel.service.UserPushTokenService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications/push-token")
@PreAuthorize("isAuthenticated()")
public class NotificationController {
    private final UserPushTokenService tokens;

    public NotificationController(UserPushTokenService tokens) {
        this.tokens = tokens;
    }

    @PostMapping
    public Map<String, Boolean> register(@AuthenticationPrincipal UserEntity user,
                                         @Valid @RequestBody ApiModels.PushTokenRequest request) {
        tokens.register(user, request);
        return Map.of("registered", true);
    }

    @DeleteMapping
    public Map<String, Boolean> remove(@AuthenticationPrincipal UserEntity user) {
        tokens.removeAll(user);
        return Map.of("removed", true);
    }
}
