package com.project.demo.dto;

import java.time.LocalDateTime;

public record PrivateMessageResponse(
    Long id,
    Long senderId,
    String senderName,
    String senderEmail,
    Long recipientId,
    String recipientName,
    String recipientEmail,
    String subject,
    String content,
    boolean read,
    LocalDateTime createdAt
) {}
