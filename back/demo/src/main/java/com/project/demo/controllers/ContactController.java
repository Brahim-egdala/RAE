package com.project.demo.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import com.project.demo.data.entity.User;
import com.project.demo.dto.ContactRequest;
import com.project.demo.dto.SimpleResponse;
import com.project.demo.services.ContactService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class ContactController {

    private final ContactService contactService;

    public ContactController(ContactService contactService) {
        this.contactService = contactService;
    }

    @PostMapping("/contact")
    public ResponseEntity<SimpleResponse> contact(@Valid @RequestBody ContactRequest request) {
        try {
            String senderEmail = request.recipientEmail();
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth instanceof JwtAuthenticationToken jwtAuth) {
                String email = jwtAuth.getToken().getClaimAsString("email");
                if (email == null || email.isBlank()) {
                    email = jwtAuth.getToken().getClaimAsString("preferred_username");
                }
                if (email != null && !email.isBlank()) {
                    senderEmail = email;
                }
            }
            contactService.processContact(
                request.senderName(),
                senderEmail,
                request.recipientEmail(),
                request.message()
            );
            return ResponseEntity.ok(SimpleResponse.ok("Message envoyé avec succès"));
        } catch (Exception e) {
            return ResponseEntity.ok(SimpleResponse.error("Erreur lors de l'envoi"));
        }
    }
}
