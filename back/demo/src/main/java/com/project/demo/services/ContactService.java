package com.project.demo.services;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.demo.data.entity.Message;
import com.project.demo.data.entity.User;
import com.project.demo.data.repositories.MessageRepository;
import com.project.demo.data.repositories.UserRepository;

@Service
public class ContactService {

    private static final Logger log = LoggerFactory.getLogger(ContactService.class);

    private static final String GLOBAL_ADMIN_EMAIL = "admin@rae.gov.mr";

    private final MessageRepository messageRepository;
    private final NotificationService notificationService;
    private final JavaMailSender mailSender;
    private final UserRepository userRepository;

    public ContactService(MessageRepository messageRepository,
                          UserRepository userRepository,
                          NotificationService notificationService,
                          JavaMailSender mailSender) {
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.mailSender = mailSender;
    }

    @Transactional
    public void sendContactToGlobalAdmin(String senderName, String senderEmail, String messageContent) {
        // Save to legacy messages table
        Message message = Message.builder()
            .email(GLOBAL_ADMIN_EMAIL)
            .observation(messageContent)
            .build();
        messageRepository.save(message);

        // Notify Global Admin (org 0)
        String label = senderName != null && !senderName.isBlank() ? senderName : senderEmail;
        String notifMessage = "Message de " + label + " : " + messageContent;
        Long adminId = userRepository.findByEmailIgnoreCase(GLOBAL_ADMIN_EMAIL)
            .map(User::getId)
            .orElse(null);
        notificationService.createNotification(0L, notifMessage, senderEmail, adminId);

        // Send email to Global Admin
        try {
            SimpleMailMessage mail = new SimpleMailMessage();
            mail.setTo(GLOBAL_ADMIN_EMAIL);
            mail.setSubject("Nouveau message de " + label + " via RAE");
            mail.setText("Vous avez reçu un message de " + label + " :\n\n" + messageContent);
            mailSender.send(mail);
            log.info("Email sent to {}", GLOBAL_ADMIN_EMAIL);
        } catch (Exception e) {
            log.warn("Failed to send email to {}: {}", GLOBAL_ADMIN_EMAIL, e.getMessage());
        }
    }
}
