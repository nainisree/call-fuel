package com.callfuel.service;

import com.callfuel.api.ApiException;
import com.callfuel.api.ApiModels;
import com.callfuel.domain.Role;
import com.callfuel.domain.UserEntity;
import com.callfuel.repo.UserRepository;
import com.callfuel.security.JwtTokenService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final JwtTokenService tokens;

    public AuthService(UserRepository users, PasswordEncoder passwords, JwtTokenService tokens) {
        this.users = users; this.passwords = passwords; this.tokens = tokens;
    }

    @Transactional
    public ApiModels.AuthResponse register(ApiModels.RegisterRequest request) {
        if (users.existsByEmailIgnoreCase(request.email())) throw ApiException.conflict("An account with this email already exists");
        if (request.role() != null && request.role() != Role.CONSUMER)
            throw new ApiException(HttpStatus.FORBIDDEN, "Public registration is limited to CONSUMER accounts");
        if (request.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
            throw ApiException.badRequest("Password must not exceed 72 UTF-8 bytes");
        UserEntity user = users.save(new UserEntity(request.displayName().trim(), request.email().trim().toLowerCase(),
                passwords.encode(request.password()), Role.CONSUMER));
        return response(user);
    }

    @Transactional(readOnly = true)
    public ApiModels.AuthResponse login(ApiModels.LoginRequest request) {
        UserEntity user = users.findByEmailIgnoreCase(request.email()).orElseThrow(() ->
                new org.springframework.security.authentication.BadCredentialsException("Bad credentials"));
        if (!passwords.matches(request.password(), user.passwordHash))
            throw new org.springframework.security.authentication.BadCredentialsException("Bad credentials");
        return response(user);
    }

    public ApiModels.AuthResponse response(UserEntity user) {
        return new ApiModels.AuthResponse(tokens.issue(user), userDto(user));
    }

    public ApiModels.UserDto userDto(UserEntity user) {
        return new ApiModels.UserDto(user.id, user.email, user.name, user.role);
    }
}
