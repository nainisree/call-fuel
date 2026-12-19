package com.callfuel.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.concurrent.ConcurrentHashMap;

public final class AuthRateLimitFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(AuthRateLimitFilter.class);
    private static final int MAX_BUCKETS = 10_000;
    private static final long LOGIN_WINDOW_MS = 60_000;
    private static final long REGISTER_WINDOW_MS = 3_600_000;
    private static final int LOGIN_LIMIT = 10;
    private static final int REGISTER_LIMIT = 5;

    private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();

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

        if (!consume(key, now, windowMs, limit)) {
            Window window = windows.get(key);
            long retryAfter = window == null ? windowMs / 1000
                    : Math.max(1, (window.windowMs - (now - window.startedAt) + 999) / 1000);
            log.warn("Authentication rate limit exceeded for {}", path);
            response.setStatus(429);
            response.setHeader("Retry-After", Long.toString(retryAfter));
            response.setContentType("application/json");
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write("{\"error\":\"Too many requests\",\"message\":\"Try again later.\"}");
            return;
        }
        filterChain.doFilter(request, response);
    }

    private synchronized boolean consume(String key, long now, long windowMs, int limit) {
        Window window = windows.get(key);
        if (window == null) {
            if (windows.size() >= MAX_BUCKETS) {
                windows.entrySet().removeIf(entry -> now - entry.getValue().startedAt >= entry.getValue().windowMs);
            }
            if (windows.size() >= MAX_BUCKETS) return false;
            windows.put(key, new Window(now, 1, windowMs));
            return true;
        }
        if (now - window.startedAt >= window.windowMs) {
            windows.put(key, new Window(now, 1, windowMs));
            return true;
        }
        if (window.count >= limit) return false;
        window.count++;
        return true;
    }

    private static final class Window {
        private final long startedAt;
        private int count;
        private final long windowMs;

        private Window(long startedAt, int count, long windowMs) {
            this.startedAt = startedAt;
            this.count = count;
            this.windowMs = windowMs;
        }
    }
}
