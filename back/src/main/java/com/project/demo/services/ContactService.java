package com.project.demo.services;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.demo.data.entity.Message;
import com.project.demo.data.repositories.MessageRepository;

import org.springframework.scheduling.annotation.Async;

@Service
public class ContactService {

    private static final Logger log = LoggerFactory.getLogger(ContactService.class);

    private static final String GLOBAL_ADMIN_EMAIL = "admin@rae.gov.mr";

    private final MessageRepository messageRepository;
    private final NotificationService notificationService;

    public ContactService(MessageRepository messageRepository,
                          NotificationService notificationService) {
        this.messageRepository = messageRepository;
        this.notificationService = notificationService;
    }
    @Async
    @Transactional
    public void sendContactToGlobalAdmin(String senderName, String senderEmail, String messageContent) {
        Message message = Message.builder()
            .email(GLOBAL_ADMIN_EMAIL)
            .observation(messageContent)
            .build();
        messageRepository.save(message);

        String label = senderName != null && !senderName.isBlank() ? senderName : senderEmail;
        String notifMessage = "Message de " + label + " : " + messageContent;
        notificationService.createNotification(0L, notifMessage, senderEmail, null);

        log.info("Contact message saved and notification sent from {}", senderEmail);
    }
}
