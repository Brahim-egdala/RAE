package com.project.demo.dto;

import jakarta.validation.constraints.NotBlank;

public record ContactRequest(
    @NotBlank String senderName,
    @NotBlank String recipientEmail,
    @NotBlank String message
) {}
