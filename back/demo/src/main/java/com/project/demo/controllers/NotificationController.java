package com.project.demo.controllers;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.AuthSession;
import com.project.demo.data.entity.Notification;
import com.project.demo.data.entity.User;
import com.project.demo.data.repositories.UserRepository;
import com.project.demo.dto.SimpleResponse;
import com.project.demo.services.NotificationService;

import jakarta.persistence.EntityNotFoundException;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final AuthSession authSession;
    private final UserRepository userRepository;

    public NotificationController(NotificationService notificationService, AuthSession authSession, UserRepository userRepository) {
        this.notificationService = notificationService;
        this.authSession = authSession;
        this.userRepository = userRepository;
    }

    private Long resolveOrgId(User user) {
        String role = user.getRole();
        if ("GLOBAL_ADMIN".equals(role)) return 0L;
        if ("ORGANIZATION_ADMIN".equals(role) || "USER".equals(role)) {
            if (user.getOrganization() != null) return user.getOrganization().getId();
            return userRepository.findOrganizationIdById(user.getId()).orElse(null);
        }
        return null;
    }

    @GetMapping
    public ResponseEntity<?> getNotifications(
            @RequestHeader("X-Auth-Token") String token,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "50") int size) {
        User user = authSession.getUser(token);
        List<Notification> combined = new ArrayList<>();
        Long orgId = resolveOrgId(user);
        if (orgId != null) {
            combined.addAll(notificationService.getNotificationsByOrg(orgId));
        }
        combined.addAll(notificationService.getNotificationsByRecipient(user.getId()));
        List<Notification> merged = new ArrayList<>(combined.stream()
            .collect(Collectors.toMap(Notification::getId, n -> n, (a, b) -> a))
            .values());
        merged.sort(Comparator.comparing(Notification::getCreatedAt).reversed());
        int start = page * size;
        int end = Math.min(start + size, merged.size());
        List<Notification> paged = start < merged.size() ? merged.subList(start, end) : List.of();
        return ResponseEntity.ok(paged);
    }

    @GetMapping("/unread-count")
    public ResponseEntity<?> getUnreadCount(@RequestHeader("X-Auth-Token") String token) {
        User user = authSession.getUser(token);
        Long orgId = resolveOrgId(user);
        long count = orgId != null ? notificationService.countUnreadByOrg(orgId) : 0;
        count += notificationService.countUnreadByRecipient(user.getId());
        return ResponseEntity.ok(new UnreadCountResponse(count));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<?> markRead(@PathVariable Long id, @RequestHeader("X-Auth-Token") String token) {
        User user = authSession.getUser(token);
        Long orgId = resolveOrgId(user);
        Notification notification = notificationService.findById(id);
        if (!notification.getOrganizationId().equals(orgId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(SimpleResponse.error("Accès refusé"));
        }
        notificationService.markAsRead(id);
        return ResponseEntity.ok(SimpleResponse.ok("Notification marquée comme lue"));
    }

    private record UnreadCountResponse(long count) {}
}
