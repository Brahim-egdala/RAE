package com.project.demo.dto;

import jakarta.validation.constraints.NotBlank;

public record PrivateMessageRequest(
    Long recipientId,
    @NotBlank String subject,
    @NotBlank String content
) {}
