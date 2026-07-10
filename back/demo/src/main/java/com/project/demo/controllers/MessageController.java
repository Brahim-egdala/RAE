package com.project.demo.controllers;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.AuthSession;
import com.project.demo.data.entity.Message;
import com.project.demo.data.entity.User;
import com.project.demo.data.repositories.MessageRepository;
import com.project.demo.dto.SimpleResponse;

@RestController
@RequestMapping("/api")
public class MessageController {

    private final MessageRepository messageRepository;
    private final AuthSession authSession;

    public MessageController(MessageRepository messageRepository, AuthSession authSession) {
        this.messageRepository = messageRepository;
        this.authSession = authSession;
    }

    @GetMapping("/messages")
    public ResponseEntity<?> getMessages(
            @RequestHeader("X-Auth-Token") String token,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "50") int size) {
        User user = authSession.getUser(token);
        String role = user.getRole();
        if (!"GLOBAL_ADMIN".equals(role) && !"ORGANIZATION_ADMIN".equals(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(SimpleResponse.error("Accès refusé"));
        }
        List<Message> all = messageRepository.findAllByOrderByCreatedAtDesc();
        int start = page * Math.min(size, 1000);
        int end = Math.min(start + Math.min(size, 1000), all.size());
        List<Message> pageContent = start < all.size() ? all.subList(start, end) : List.of();
        return ResponseEntity.ok(pageContent);
    }
}
