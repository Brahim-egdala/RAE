package com.project.demo.dto;

public record UserResponse(
	Long id,
	String fullName,
	String email,
	String role,
	String permission,
	Long organizationId,
	String organizationName,
	boolean active
) {}
