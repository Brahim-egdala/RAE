package com.project.demo.dto;

import jakarta.validation.constraints.NotNull;

public record DependencyRequest(
	@NotNull Long sourceApplicationId,
	@NotNull Long targetApplicationId,
	Long dependencyTypeId,
	String relationshipType,
	String description
) {}
