package com.project.demo.dto;

public record AuthResponse(
	Long id,
	String fullName,
	String email,
	String role,
	String permission,
	Long organizationId
) {}
