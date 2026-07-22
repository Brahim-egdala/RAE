package com.project.demo.dto;

public record SearchResultDto(
    Long id,
    String name,
    String type,
    String description,
    Long organizationId,
    String organizationName
) {}