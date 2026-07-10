package com.project.demo.dto;

import jakarta.validation.constraints.NotBlank;

public record DependencyTypeRequest(
	@NotBlank String type
) {}
