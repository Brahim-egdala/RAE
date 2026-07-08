package com.project.demo.dto;

public record DependencyResponse(
	Long id,
	Long sourceApplicationId,
	Long targetApplicationId,
	Long dependencyTypeId
) {}
