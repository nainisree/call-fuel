package com.callfuel.api;

import com.callfuel.domain.UserEntity;
import com.callfuel.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;
    public AuthController(AuthService auth) { this.auth = auth; }

    @PostMapping("/register")
    public ApiModels.AuthResponse register(@Valid @RequestBody ApiModels.RegisterRequest request) {
        return auth.register(request);
    }

    @PostMapping("/login")
    public ApiModels.AuthResponse login(@Valid @RequestBody ApiModels.LoginRequest request) {
        return auth.login(request);
    }

    @GetMapping("/me")
    public ApiModels.UserDto me(@AuthenticationPrincipal UserEntity user) { return auth.userDto(user); }
}
