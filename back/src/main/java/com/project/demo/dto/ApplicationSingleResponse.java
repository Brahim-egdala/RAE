package com.project.demo.dto;

public record ApplicationSingleResponse(
    boolean success,
    ApplicationDto application
) {}