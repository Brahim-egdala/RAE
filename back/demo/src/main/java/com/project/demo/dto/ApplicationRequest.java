package com.project.demo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record ApplicationRequest(
	@NotBlank String name,
	String description,
	String status,
	String hostingEnvironment,
	LocalDate startDate,
	String criticality,
	String code,
	LocalDate productionDate,
	String logoUrl,
	@NotNull Long organizationId,
	Long operatingSystemId,
	String technologies,
	String dependencies
) {}
