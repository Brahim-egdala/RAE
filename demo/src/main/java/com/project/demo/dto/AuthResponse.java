package com.project.demo.dto;

public record AuthResponse(
	Long id,
	String fullName,
	String email,
	String role,
	Long organizationId
) {}
