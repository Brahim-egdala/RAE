package com.project.demo.dto;

import jakarta.validation.constraints.NotBlank;

public record PermissionRequest(
	@NotBlank String permission
) {}
