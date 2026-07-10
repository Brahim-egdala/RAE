package com.project.demo.services;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.demo.auth.UnauthorizedException;
import com.project.demo.data.entity.PrivateMessage;
import com.project.demo.data.entity.User;
import com.project.demo.data.repositories.PrivateMessageRepository;
import com.project.demo.data.repositories.UserRepository;
import com.project.demo.dto.PrivateMessageRequest;
import com.project.demo.dto.PrivateMessageResponse;

import jakarta.persistence.EntityNotFoundException;

@Service
public class PrivateMessageService {

    private static final Logger log = LoggerFactory.getLogger(PrivateMessageService.class);

    private final PrivateMessageRepository repository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public PrivateMessageService(PrivateMessageRepository repository, UserRepository userRepository, NotificationService notificationService) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public PrivateMessageResponse send(PrivateMessageRequest request, User sender) {
        log.info("PM_DEBUG: send() called, request.recipientId()={}, sender.getId()={}", request.recipientId(), sender.getId());
        User recipient = userRepository.findById(request.recipientId())
            .orElseThrow(() -> new EntityNotFoundException("Destinataire introuvable"));

        PrivateMessage msg = PrivateMessage.builder()
            .senderId(sender.getId())
            .recipientId(recipient.getId())
            .subject(request.subject())
            .content(request.content())
            .build();

        PrivateMessageResponse response = toResponse(repository.save(msg), sender, recipient);

        try {
            Long orgId;
            if ("GLOBAL_ADMIN".equals(recipient.getRole())) {
                orgId = 0L;
            } else {
                orgId = userRepository.findOrganizationIdById(recipient.getId()).orElse(null);
            }
            log.info("PM_DEBUG: senderId={}, recipientId={}, recipientRole={}, resolvedOrgId={}",
                sender.getId(), recipient.getId(), recipient.getRole(), orgId);
            if (orgId != null) {
                log.info("PM_DEBUG: calling createNotification with 4th arg recipientId={}", recipient.getId());
                notificationService.createNotification(orgId, "Nouveau message privé de " + sender.getFullName() + " : " + request.subject(), sender.getEmail(), recipient.getId());
            } else {
                log.warn("PM_DEBUG: orgId is null, notification NOT created");
            }
        } catch (Exception e) {
            log.error("PM_DEBUG: notification creation failed", e);
        }

        return response;
    }

    @Transactional(readOnly = true)
    public List<PrivateMessageResponse> getInbox(User currentUser) {
        List<PrivateMessage> messages = repository.findByRecipientIdOrderByCreatedAtDesc(currentUser.getId());
        java.util.Set<Long> senderIds = messages.stream().map(PrivateMessage::getSenderId).collect(java.util.stream.Collectors.toSet());
        java.util.Map<Long, User> senderMap = userRepository.findAllById(senderIds).stream()
            .collect(java.util.stream.Collectors.toMap(User::getId, u -> u));
        return messages.stream()
            .map(m -> toResponse(m, senderMap.get(m.getSenderId()), currentUser))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<PrivateMessageResponse> getInbox(User currentUser, int page, int size) {
        List<PrivateMessageResponse> all = getInbox(currentUser);
        int start = page * size;
        int end = Math.min(start + size, all.size());
        return start < all.size() ? all.subList(start, end) : List.of();
    }

    @Transactional(readOnly = true)
    public List<PrivateMessageResponse> getSent(User currentUser) {
        List<PrivateMessage> messages = repository.findBySenderIdOrderByCreatedAtDesc(currentUser.getId());
        java.util.Set<Long> recipientIds = messages.stream().map(PrivateMessage::getRecipientId).collect(java.util.stream.Collectors.toSet());
        java.util.Map<Long, User> recipientMap = userRepository.findAllById(recipientIds).stream()
            .collect(java.util.stream.Collectors.toMap(User::getId, u -> u));
        return messages.stream()
            .map(m -> toResponse(m, currentUser, recipientMap.get(m.getRecipientId())))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<PrivateMessageResponse> getSent(User currentUser, int page, int size) {
        List<PrivateMessageResponse> all = getSent(currentUser);
        int start = page * size;
        int end = Math.min(start + size, all.size());
        return start < all.size() ? all.subList(start, end) : List.of();
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(User currentUser) {
        return repository.countByRecipientIdAndReadFalse(currentUser.getId());
    }

    @Transactional
    public void markAsRead(Long id, User currentUser) {
        PrivateMessage msg = repository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Message introuvable"));

        if (!msg.getRecipientId().equals(currentUser.getId())) {
            throw new UnauthorizedException("Vous ne pouvez marquer comme lu que vos propres messages");
        }

        msg.setRead(true);
        repository.save(msg);
    }

    private PrivateMessageResponse toResponse(PrivateMessage msg, User sender, User recipient) {
        return new PrivateMessageResponse(
            msg.getId(),
            msg.getSenderId(),
            sender != null ? sender.getFullName() : "Utilisateur supprimé",
            sender != null ? sender.getEmail() : "—",
            msg.getRecipientId(),
            recipient != null ? recipient.getFullName() : "Utilisateur supprimé",
            recipient != null ? recipient.getEmail() : "—",
            msg.getSubject(),
            msg.getContent(),
            msg.isRead(),
            msg.getCreatedAt()
        );
    }
}
