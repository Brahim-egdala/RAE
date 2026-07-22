package com.project.demo.services;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

@Service
public class RateLimiterService {

    private final Map<String, AttemptEntry> attempts = new ConcurrentHashMap<>();

    private static final int MAX_ATTEMPTS = 5;
    private static final long WINDOW_MINUTES = 15;

    private record AttemptEntry(int count, Instant windowStart) {}

    public boolean isAllowed(String key) {
        return attempts.compute(key, (k, entry) -> {
            Instant now = Instant.now();
            if (entry == null || now.isAfter(entry.windowStart().plusSeconds(WINDOW_MINUTES * 60))) {
                return new AttemptEntry(1, now);
            }
            if (entry.count() >= MAX_ATTEMPTS) {
                return entry;
            }
            return new AttemptEntry(entry.count() + 1, entry.windowStart());
        }).count() < MAX_ATTEMPTS;
    }

    public void clear(String key) {
        attempts.remove(key);
    }
}
