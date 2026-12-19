package com.callfuel.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

public final class AuthRateLimitFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(AuthRateLimitFilter.class);
    private static final long LOGIN_WINDOW_MS = 60_000;
    private static final long REGISTER_WINDOW_MS = 3_600_000;
    private static final long SERVICE_UNAVAILABLE_RETRY_SECONDS = 30;
    private static final int LOGIN_LIMIT = 10;
    private static final int REGISTER_LIMIT = 5;

    private final AuthAttemptCounter attempts;

    public AuthRateLimitFilter(AuthAttemptCounter attempts) {
        this.attempts = attempts;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getMethod().equals("POST")
                || !(request.getRequestURI().equals("/api/auth/login")
                || request.getRequestURI().equals("/api/auth/register"));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String path = request.getRequestURI();
        boolean login = path.endsWith("/login");
        long windowMs = login ? LOGIN_WINDOW_MS : REGISTER_WINDOW_MS;
        int limit = login ? LOGIN_LIMIT : REGISTER_LIMIT;
        String key = path + "|" + request.getRemoteAddr();
        long now = System.currentTimeMillis();
        long count;
        try {
            count = attempts.record(key, now, windowMs);
        } catch (DataAccessException exception) {
            log.error("Shared authentication rate limiter is unavailable", exception);
            response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
            response.setHeader("Retry-After", Long.toString(SERVICE_UNAVAILABLE_RETRY_SECONDS));
            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write("{\"error\":\"Authentication temporarily unavailable\",\"message\":\"Try again later.\"}");
            return;
        }

        if (count > limit) {
            log.warn("Authentication rate limit exceeded for {}", path);
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader("Retry-After", Long.toString(Math.max(1, windowMs / 1000)));
            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write("{\"error\":\"Too many requests\",\"message\":\"Try again later.\"}");
            return;
        }
        filterChain.doFilter(request, response);
    }
}
