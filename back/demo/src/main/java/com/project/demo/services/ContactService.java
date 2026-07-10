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

    private final MessageRepository messageRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final JavaMailSender mailSender;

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
    public void processContact(String senderName, String senderEmail, String recipientEmail, String messageContent) {
        // Save to legacy messages table
        Message message = Message.builder()
            .email(recipientEmail)
            .observation(messageContent)
            .build();
        messageRepository.save(message);

        // Look up recipient user
        User recipient = null;
        try {
            recipient = userRepository.findByEmail(recipientEmail).orElse(null);
        } catch (Exception e) {
            log.warn("Could not look up recipient email {}: {}", recipientEmail, e.getMessage());
        }

        // Route all contact messages to Global Admin (org 0)
        String notifMessage = "Message de " + senderName + " : " + messageContent;
        notificationService.createNotification(0L, notifMessage, senderEmail);

        // Send email
        try {
            SimpleMailMessage mail = new SimpleMailMessage();
            mail.setTo(recipientEmail);
            mail.setSubject("Nouveau message de " + senderName + " via RAE");
            mail.setText("Vous avez reçu un message de " + senderName + " :\n\n" + messageContent);
            mailSender.send(mail);
            log.info("Email sent to {}", recipientEmail);
        } catch (Exception e) {
            log.warn("Failed to send email to {}: {}", recipientEmail, e.getMessage());
        }
    }
}
