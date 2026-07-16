package com.project.demo.controllers;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.UserContext;
import com.project.demo.dto.PrivateMessageRequest;
import com.project.demo.dto.PrivateMessageResponse;
import com.project.demo.services.PrivateMessageService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/private-messages")
public class PrivateMessageController {

    private final PrivateMessageService privateMessageService;

    public PrivateMessageController(PrivateMessageService privateMessageService) {
        this.privateMessageService = privateMessageService;
    }

    @PostMapping
    public ResponseEntity<PrivateMessageResponse> send(
            @Valid @RequestBody PrivateMessageRequest request) {
        return ResponseEntity.ok(privateMessageService.send(request, UserContext.currentUser()));
    }

    @GetMapping("/inbox")
    public ResponseEntity<List<PrivateMessageResponse>> getInbox(
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "50") int size) {
        return ResponseEntity.ok(privateMessageService.getInbox(UserContext.currentUser(), page, Math.min(size, 1000)));
    }

    @GetMapping("/sent")
    public ResponseEntity<List<PrivateMessageResponse>> getSent(
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "50") int size) {
        return ResponseEntity.ok(privateMessageService.getSent(UserContext.currentUser(), page, Math.min(size, 1000)));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount() {
        long count = privateMessageService.getUnreadCount(UserContext.currentUser());
        return ResponseEntity.ok(Map.of("count", count));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Map<String, String>> markAsRead(@PathVariable Long id) {
        privateMessageService.markAsRead(id, UserContext.currentUser());
        return ResponseEntity.ok(Map.of("success", "true"));
    }
}
