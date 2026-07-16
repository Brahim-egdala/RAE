package com.project.demo.auth;

import org.springframework.stereotype.Component;

import com.project.demo.data.entity.User;

/**
 * @deprecated Use {@link UserContext#currentUser()} instead.
 * All controllers should migrate from authSession.getUser(token) to UserContext.currentUser().
 */
@Deprecated
@Component
public class AuthSession {

    public String createSession(User user) {
        throw new UnsupportedOperationException("Connexion via Keycloak requise");
    }

    public User getUser(String token) {
        return UserContext.currentUser();
    }

    public void removeSession(String token) {
        // Sessions are stateless; no action needed
    }

    public void removeSessionsForUser(Long userId) {
        // Sessions are stateless; no action needed
    }
}
