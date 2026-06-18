package com.project.demo.dto;

public record UserResponse(
	Long id,
	String fullName,
	String email,
	String role,
	Long organizationId
) {}
