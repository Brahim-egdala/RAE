package com.project.demo.auth;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

import com.project.demo.data.entity.User;

@Component
public class AuthSession {

    static final long SESSION_DURATION_HOURS = 24;

    private record SessionEntry(User user, Instant createdAt) {}

    private final Map<String, SessionEntry> sessions = new ConcurrentHashMap<>();

    public String createSession(User user) {
        cleanup();
        String token = UUID.randomUUID().toString();
        sessions.put(token, new SessionEntry(user, Instant.now()));
        return token;
    }

    public User getUser(String token) {
        if (token == null || token.isBlank()) {
            throw new UnauthorizedException("Authentification requise");
        }
        SessionEntry entry = sessions.get(token);
        if (entry == null) {
            throw new UnauthorizedException("Session invalide ou expirée");
        }
        if (Instant.now().isAfter(entry.createdAt().plusSeconds(SESSION_DURATION_HOURS * 3600))) {
            sessions.remove(token);
            throw new UnauthorizedException("Session expirée");
        }
        return entry.user();
    }

    public void removeSession(String token) {
        sessions.remove(token);
    }

    public void removeSessionsForUser(Long userId) {
        sessions.entrySet().removeIf(e -> e.getValue().user().getId().equals(userId));
    }

    private void cleanup() {
        Instant cutoff = Instant.now().minusSeconds(SESSION_DURATION_HOURS * 3600);
        sessions.entrySet().removeIf(e -> e.getValue().createdAt().isBefore(cutoff));
    }
}
