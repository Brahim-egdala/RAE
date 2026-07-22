package com.project.demo.dto;

public record OrganizationResponse(
	Long id,
	String name,
	String description,
	boolean active
) {}
