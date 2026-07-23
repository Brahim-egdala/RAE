package com.project.demo.auth;

import java.io.IOException;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.project.demo.data.entity.User;
import com.project.demo.data.repositories.UserRepository;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class AuthFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(AuthFilter.class);

    private final UserRepository userRepository;
    private JwtDecoder jwtDecoder;

    public AuthFilter(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    private JwtDecoder getDecoder() {
        if (jwtDecoder == null) {
            String jwkUri = System.getenv().getOrDefault("APP_KEYCLOAK_JWK_URI",
                "http://localhost:8080/realms/rae/protocol/openid-connect/certs");
            jwtDecoder = NimbusJwtDecoder
                .withJwkSetUri(jwkUri)
                .build();
        }
        return jwtDecoder;
    }

    @Override
    @SuppressWarnings("unchecked")
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        String method = request.getMethod();

        if (isPublic(path, method)) {
            chain.doFilter(request, response);
            return;
        }

        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json");
            response.getWriter().write("{\"error\":\"Authentification requise\"}");
            return;
        }

        String tokenValue = authHeader.substring(7);
        Jwt jwt;
        try {
            jwt = getDecoder().decode(tokenValue);
        } catch (Exception e) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json");
            response.getWriter().write("{\"error\":\"Jeton invalide\"}");
            return;
        }

        if (jwt.getExpiresAt() != null && Instant.now().isAfter(jwt.getExpiresAt())) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json");
            response.getWriter().write("{\"error\":\"Jeton expiré\"}");
            return;
        }

        String email = jwt.getClaimAsString("email");
        if (email == null || email.isBlank()) {
            email = jwt.getClaimAsString("preferred_username");
        }
        if (email == null || email.isBlank()) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json");
            response.getWriter().write("{\"error\":\"Email introuvable dans le jeton\"}");
            return;
        }

        List<String> realmRoles = List.of();
        Map<String, Object> realmAccess = jwt.getClaim("realm_access");
        if (realmAccess instanceof Map) {
            Object rolesObj = realmAccess.get("roles");
            if (rolesObj instanceof List) {
                realmRoles = (List<String>) rolesObj;
            }
        }

        String keycloakId = jwt.getSubject();
        User user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (user == null) {
            String fullName = jwt.getClaimAsString("name");
            if (fullName == null || fullName.isBlank()) {
                fullName = jwt.getClaimAsString("preferred_username");
            }
            if (fullName == null || fullName.isBlank()) {
                fullName = email;
            }
            String permission = realmRoles.contains("GLOBAL_ADMIN") ? "FULL_ACCESS" : "READ_ONLY";
            user = User.builder()
                .email(email)
                .fullName(fullName)
                .password(java.util.UUID.randomUUID().toString())
                .keycloakId(keycloakId)
                .active(true)
                .permission(permission)
                .build();
            user = userRepository.save(user);
        } else if (user.getKeycloakId() == null && keycloakId != null) {
            user.setKeycloakId(keycloakId);
            userRepository.save(user);
        }
        if (!user.isActive()) {
            log.warn("Blocked request from deactivated user: {}", email);
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            response.setContentType("application/json");
            response.getWriter().write("{\"error\":\"Votre compte a été suspendu. Veuillez contacter l'administrateur.\",\"error_code\":\"ACCOUNT_SUSPENDED\"}");
            return;
        }
        if (user.getOrganization() != null && !user.getOrganization().isActive()) {
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            response.setContentType("application/json");
            response.getWriter().write("{\"error\":\"Organisation désactivée\"}");
            return;
        }

        Collection<GrantedAuthority> authorities = realmRoles.stream()
            .filter(r -> r.equals("GLOBAL_ADMIN") || r.equals("ORGANIZATION_ADMIN") || r.equals("USER"))
            .map(r -> new SimpleGrantedAuthority("ROLE_" + r))
            .collect(Collectors.toList());

        UsernamePasswordAuthenticationToken userAuth =
            new UsernamePasswordAuthenticationToken(user, null, authorities);
        SecurityContextHolder.getContext().setAuthentication(userAuth);

        request.setAttribute("currentUser", user);
        request.setAttribute("authToken", tokenValue);

        chain.doFilter(request, response);
    }

    private boolean isPublic(String path, String method) {
        if (path.equals("/api/contact") && method.equals("POST")) {
            return true;
        }
        if (path.matches("/api/organizations/\\d+") && method.equals("GET")) {
            return true;
        }
        if (path.startsWith("/uploads/")) {
            return true;
        }
        return false;
    }
}
