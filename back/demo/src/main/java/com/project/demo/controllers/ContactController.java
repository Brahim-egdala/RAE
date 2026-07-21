package com.project.demo.controllers;

import java.time.Instant;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import com.project.demo.dto.ContactRequest;
import com.project.demo.dto.SimpleResponse;
import com.project.demo.services.ContactService;
import com.project.demo.data.repositories.UserRepository;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class ContactController {

    private final ContactService contactService;
    private final JwtDecoder jwtDecoder;
    private final UserRepository userRepository;

    public ContactController(ContactService contactService, JwtDecoder jwtDecoder, UserRepository userRepository) {
        this.contactService = contactService;
        this.jwtDecoder = jwtDecoder;
        this.userRepository = userRepository;
    }

    @PostMapping("/contact")
    public ResponseEntity<SimpleResponse> contact(@Valid @RequestBody ContactRequest request,
            HttpServletRequest httpRequest) {
        try {
            String senderEmail = request.email();
            String senderName = "";

            if (senderEmail == null || senderEmail.isBlank()) {
                Authentication auth = SecurityContextHolder.getContext().getAuthentication();
                if (auth instanceof JwtAuthenticationToken jwtAuth) {
                    senderEmail = extractEmail(jwtAuth.getToken());
                    senderName = extractName(jwtAuth.getToken());
                } else {
                    String authHeader = httpRequest.getHeader("Authorization");
                    if (authHeader != null && authHeader.startsWith("Bearer ")) {
                        try {
                            Jwt jwt = jwtDecoder.decode(authHeader.substring(7));
                            if (jwt.getExpiresAt() == null || Instant.now().isBefore(jwt.getExpiresAt())) {
                                senderEmail = extractEmail(jwt);
                                senderName = extractName(jwt);
                            }
                        } catch (Exception ignored) {
                        }
                    }
                }
            } else {
                Authentication auth = SecurityContextHolder.getContext().getAuthentication();
                if (auth instanceof JwtAuthenticationToken jwtAuth) {
                    senderName = extractName(jwtAuth.getToken());
                }
            }

            if (senderEmail != null && !senderEmail.isBlank()) {
                if (!userRepository.findByEmailIgnoreCase(senderEmail).isPresent()) {
                    return ResponseEntity.ok(SimpleResponse.error("ce portail est réservé juste pour les mails ayant autorisation d'accès au site"));
                }
            }

            contactService.sendContactToGlobalAdmin(senderName, senderEmail, request.message());
            return ResponseEntity.ok(SimpleResponse.ok("Message envoyé avec succès"));
        } catch (Exception e) {
            return ResponseEntity.ok(SimpleResponse.error("Erreur lors de l'envoi"));
        }
    }

    private String extractEmail(Jwt jwt) {
        String email = jwt.getClaimAsString("email");
        if (email == null || email.isBlank()) {
            email = jwt.getClaimAsString("preferred_username");
        }
        return email != null ? email : "";
    }

    private String extractName(Jwt jwt) {
        String name = jwt.getClaimAsString("name");
        return name != null ? name : "";
    }
}
