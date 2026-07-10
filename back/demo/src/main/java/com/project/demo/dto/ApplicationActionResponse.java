package com.project.demo.dto;

public record ApplicationActionResponse(
    boolean success,
    String message,
    Long id
) {
    public ApplicationActionResponse(boolean success, String message) {
        this(success, message, null);
    }
}