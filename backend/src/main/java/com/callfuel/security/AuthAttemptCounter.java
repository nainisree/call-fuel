package com.callfuel.security;

public interface AuthAttemptCounter {
    long record(String key, long nowMs, long windowMs);
}
