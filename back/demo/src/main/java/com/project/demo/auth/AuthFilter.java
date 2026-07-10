package com.project.demo.auth;

import java.io.IOException;

import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.project.demo.data.entity.User;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class AuthFilter extends OncePerRequestFilter {

    private final AuthSession authSession;

    public AuthFilter(AuthSession authSession) {
        this.authSession = authSession;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        String method = request.getMethod();

        if (isPublic(path, method)) {
            chain.doFilter(request, response);
            return;
        }

        String token = request.getHeader("X-Auth-Token");
        if (token == null || token.isBlank()) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json");
            response.getWriter().write("{\"error\":\"Authentification requise\"}");
            return;
        }

        try {
            User user = authSession.getUser(token);
            if (!user.isActive()) {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType("application/json");
                response.getWriter().write("{\"error\":\"Your account has been blocked.\"}");
                return;
            }
            if (user.getOrganization() != null && !user.getOrganization().isActive()) {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType("application/json");
                response.getWriter().write("{\"error\":\"Organisation désactivée\"}");
                return;
            }
            request.setAttribute("currentUser", user);
            request.setAttribute("authToken", token);
        } catch (UnauthorizedException e) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json");
            response.getWriter().write("{\"error\":\"Session invalide ou expirée\"}");
            return;
        }

        chain.doFilter(request, response);
    }

	private boolean isPublic(String path, String method) {
		if (path.equals("/api/auth/login") || path.equals("/api/auth/register")
				|| path.equals("/api/auth/reset-password-request")) {
			return true;
		}
		if (path.equals("/api/contact") && method.equals("POST")) {
			return true;
		}
		if (path.startsWith("/api/organizations") && method.equals("GET")) {
			return true;
		}
		if (path.startsWith("/uploads/")) {
			return true;
		}
		return false;
	}
}
