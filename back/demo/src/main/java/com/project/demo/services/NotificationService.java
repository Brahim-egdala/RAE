package com.project.demo.services;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.demo.data.entity.Notification;
import com.project.demo.data.repositories.NotificationRepository;

import jakarta.persistence.EntityNotFoundException;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public void createNotification(Long organizationId, String message) {
        createNotification(organizationId, message, null);
    }

    @Transactional
    public void createNotification(Long organizationId, String message, String senderEmail) {
        log.info("NOTIF_DEBUG: entered 3-arg createNotification(orgId={}, senderEmail={})", organizationId, senderEmail);
        createNotification(organizationId, message, senderEmail, null);
    }

    @Transactional
    public void createNotification(Long organizationId, String message, String senderEmail, Long recipientId) {
        log.info("NOTIF_DEBUG: entered 4-arg createNotification(orgId={}, senderEmail={}, recipientId={})", organizationId, senderEmail, recipientId);
        Notification notification = Notification.builder()
            .organizationId(organizationId)
            .message(message)
            .senderEmail(senderEmail)
            .recipientId(recipientId)
            .build();
        log.info("NOTIF_DEBUG: after builder, notification.getRecipientId()={}", notification.getRecipientId());
        Notification saved = notificationRepository.save(notification);
        log.info("NOTIF_DEBUG: after save, saved.getId()={}, saved.getRecipientId()={}", saved.getId(), saved.getRecipientId());
    }

    @Transactional(readOnly = true)
    public List<Notification> getNotificationsByOrg(Long organizationId) {
        return notificationRepository.findByOrganizationIdAndRecipientIdIsNullOrderByCreatedAtDesc(organizationId);
    }

    @Transactional(readOnly = true)
    public List<Notification> getNotificationsByOrg(Long organizationId, int page, int size) {
        List<Notification> all = notificationRepository.findByOrganizationIdAndRecipientIdIsNullOrderByCreatedAtDesc(organizationId);
        int start = page * size;
        int end = Math.min(start + size, all.size());
        return start < all.size() ? all.subList(start, end) : List.of();
    }

    @Transactional(readOnly = true)
    public long countUnreadByOrg(Long organizationId) {
        return notificationRepository.countByOrganizationIdAndRecipientIdIsNullAndReadFalse(organizationId);
    }

    @Transactional(readOnly = true)
    public List<Notification> getNotificationsByRecipient(Long recipientId) {
        return notificationRepository.findByRecipientIdOrderByCreatedAtDesc(recipientId);
    }

    @Transactional(readOnly = true)
    public long countUnreadByRecipient(Long recipientId) {
        return notificationRepository.countByRecipientIdAndReadFalse(recipientId);
    }

    @Transactional(readOnly = true)
    public Notification findById(Long id) {
        return notificationRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Notification introuvable"));
    }

    @Transactional
    public void markAsRead(Long id) {
        Notification notification = notificationRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Notification introuvable"));
        notification.setRead(true);
        notificationRepository.save(notification);
    }
}
