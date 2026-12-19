CREATE TABLE auth_rate_limit_windows (
    bucket_key VARCHAR(512) PRIMARY KEY,
    window_started_at_ms BIGINT NOT NULL,
    request_count BIGINT NOT NULL CHECK (request_count > 0)
);

CREATE INDEX auth_rate_limit_windows_expiry_idx
    ON auth_rate_limit_windows (window_started_at_ms);
