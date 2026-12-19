package com.callfuel.security;

import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.util.concurrent.ConcurrentHashMap;

@Component
@Profile("!prod")
public final class InMemoryAuthAttemptCounter implements AuthAttemptCounter {
    private static final int MAX_BUCKETS = 10_000;
    private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();

    @Override
    public synchronized long record(String key, long nowMs, long windowMs) {
        Window window = windows.get(key);
        if (window == null) {
            if (windows.size() >= MAX_BUCKETS) {
                windows.entrySet().removeIf(entry ->
                        nowMs - entry.getValue().startedAt >= entry.getValue().windowMs);
            }
            if (windows.size() >= MAX_BUCKETS) return Long.MAX_VALUE;
            windows.put(key, new Window(nowMs, 1, windowMs));
            return 1;
        }
        if (nowMs - window.startedAt >= window.windowMs) {
            windows.put(key, new Window(nowMs, 1, windowMs));
            return 1;
        }
        window.count++;
        return window.count;
    }

    private static final class Window {
        private final long startedAt;
        private long count;
        private final long windowMs;

        private Window(long startedAt, long count, long windowMs) {
            this.startedAt = startedAt;
            this.count = count;
            this.windowMs = windowMs;
        }
    }
}
