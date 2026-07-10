package com.project.demo.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.AuthSession;
import com.project.demo.data.entity.User;
import com.project.demo.dto.ContactRequest;
import com.project.demo.dto.SimpleResponse;
import com.project.demo.services.ContactService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class ContactController {

    private final ContactService contactService;
    private final AuthSession authSession;

    public ContactController(ContactService contactService, AuthSession authSession) {
        this.contactService = contactService;
        this.authSession = authSession;
    }

    @PostMapping("/contact")
    public ResponseEntity<SimpleResponse> contact(
            @Valid @RequestBody ContactRequest request,
            @RequestHeader(value = "X-Auth-Token", required = false) String token) {
        try {
            User user = null;
            if (token != null && !token.isEmpty()) {
                try { user = authSession.getUser(token); } catch (Exception ignored) {}
            }
            String senderEmail = user != null ? user.getEmail() : request.recipientEmail();
            contactService.processContact(
                request.senderName(),
                senderEmail,
                request.recipientEmail(),
                request.message()
            );
            return ResponseEntity.ok(SimpleResponse.ok("Message envoyé avec succès"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(SimpleResponse.error("Authentification requise"));
        }
    }
}
