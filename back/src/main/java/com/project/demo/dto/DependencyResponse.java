package com.project.demo.dto;

public record DependencyResponse(
	Long id,
	Long sourceApplicationId,
	String sourceApplicationName,
	Long targetApplicationId,
	String targetApplicationName,
	Long dependencyTypeId,
	String relationshipType,
	String description
) {}
