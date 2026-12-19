package com.callfuel.security;

import com.callfuel.config.AppProperties;
import com.callfuel.domain.UserEntity;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;

@Service
public class JwtTokenService {
    private final AppProperties properties;
    private final Environment environment;
    private SecretKey key;

    public JwtTokenService(AppProperties properties, Environment environment) {
        this.properties = properties;
        this.environment = environment;
    }

    @PostConstruct
    void initialize() {
        String secret = properties.getJwt().getSecret();
        boolean demo = environment.acceptsProfiles(org.springframework.core.env.Profiles.of("demo", "test"));
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException("JWT_SECRET must be set outside the explicit demo/test profile");
        }
        byte[] bytes;
        try {
            bytes = secret.matches("^[A-Za-z0-9+/]+={0,2}$") && secret.length() >= 44
                    ? Decoders.BASE64.decode(secret) : secret.getBytes(StandardCharsets.UTF_8);
        } catch (RuntimeException ex) {
            bytes = secret.getBytes(StandardCharsets.UTF_8);
        }
        if (bytes.length < 32) throw new IllegalStateException("JWT_SECRET must contain at least 32 bytes");
        if (!demo && secret.toLowerCase().contains("demo-only")) {
            throw new IllegalStateException("Demo JWT secret is prohibited outside the demo/test profile");
        }
        key = Keys.hmacShaKeyFor(bytes);
    }

    public String issue(UserEntity user) {
        Instant now = Instant.now();
        return Jwts.builder().subject(user.email).claim("role", user.role.name())
                .issuedAt(Date.from(now)).expiration(Date.from(now.plusSeconds(properties.getJwt().getExpirationMinutes() * 60)))
                .signWith(key).compact();
    }

    public String subject(String token) {
        Claims claims = Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
        return claims.getSubject();
    }
}
