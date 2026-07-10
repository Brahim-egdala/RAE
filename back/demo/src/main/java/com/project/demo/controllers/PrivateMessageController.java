package com.project.demo.controllers;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.AuthSession;
import com.project.demo.dto.PrivateMessageRequest;
import com.project.demo.dto.PrivateMessageResponse;
import com.project.demo.services.PrivateMessageService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/private-messages")
public class PrivateMessageController {

    private final PrivateMessageService privateMessageService;
    private final AuthSession authSession;

    public PrivateMessageController(PrivateMessageService privateMessageService, AuthSession authSession) {
        this.privateMessageService = privateMessageService;
        this.authSession = authSession;
    }

    @PostMapping
    public ResponseEntity<PrivateMessageResponse> send(
            @Valid @RequestBody PrivateMessageRequest request,
            @RequestHeader("X-Auth-Token") String token) {
        return ResponseEntity.ok(privateMessageService.send(request, authSession.getUser(token)));
    }

    @GetMapping("/inbox")
    public ResponseEntity<List<PrivateMessageResponse>> getInbox(
            @RequestHeader("X-Auth-Token") String token,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "50") int size) {
        return ResponseEntity.ok(privateMessageService.getInbox(authSession.getUser(token), page, Math.min(size, 1000)));
    }

    @GetMapping("/sent")
    public ResponseEntity<List<PrivateMessageResponse>> getSent(
            @RequestHeader("X-Auth-Token") String token,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "50") int size) {
        return ResponseEntity.ok(privateMessageService.getSent(authSession.getUser(token), page, Math.min(size, 1000)));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount(
            @RequestHeader("X-Auth-Token") String token) {
        long count = privateMessageService.getUnreadCount(authSession.getUser(token));
        return ResponseEntity.ok(Map.of("count", count));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Map<String, String>> markAsRead(
            @PathVariable Long id,
            @RequestHeader("X-Auth-Token") String token) {
        privateMessageService.markAsRead(id, authSession.getUser(token));
        return ResponseEntity.ok(Map.of("success", "true"));
    }
}
