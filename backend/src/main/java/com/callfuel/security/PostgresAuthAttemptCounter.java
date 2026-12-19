package com.callfuel.security;

import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.concurrent.atomic.AtomicLong;

@Component
@Profile("prod")
public final class PostgresAuthAttemptCounter implements AuthAttemptCounter {
    private static final long MAX_WINDOW_MS = 3_600_000;
    private static final long CLEANUP_INTERVAL_MS = 300_000;
    private static final String UPSERT_SQL = """
            INSERT INTO auth_rate_limit_windows (bucket_key, window_started_at_ms, request_count)
            VALUES (?, ?, 1)
            ON CONFLICT (bucket_key) DO UPDATE SET
                window_started_at_ms = CASE
                    WHEN auth_rate_limit_windows.window_started_at_ms <= ? THEN EXCLUDED.window_started_at_ms
                    ELSE auth_rate_limit_windows.window_started_at_ms
                END,
                request_count = CASE
                    WHEN auth_rate_limit_windows.window_started_at_ms <= ? THEN 1
                    ELSE auth_rate_limit_windows.request_count + 1
                END
            RETURNING request_count
            """;

    private final JdbcTemplate jdbc;
    private final AtomicLong nextCleanupAtMs = new AtomicLong();

    public PostgresAuthAttemptCounter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public long record(String key, long nowMs, long windowMs) {
        cleanExpiredRows(nowMs);
        Long count = jdbc.queryForObject(UPSERT_SQL, Long.class,
                key, nowMs, nowMs - windowMs, nowMs - windowMs);
        return count == null ? Long.MAX_VALUE : count;
    }

    private void cleanExpiredRows(long nowMs) {
        long nextCleanup = nextCleanupAtMs.get();
        if (nowMs >= nextCleanup && nextCleanupAtMs.compareAndSet(nextCleanup, nowMs + CLEANUP_INTERVAL_MS)) {
            jdbc.update("DELETE FROM auth_rate_limit_windows WHERE window_started_at_ms < ?",
                    nowMs - MAX_WINDOW_MS);
        }
    }
}
