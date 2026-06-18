package com.project.demo.dto;

import java.util.Map;

public record DashboardStats(
	long totalOrganizations,
	long totalUsers,
	long totalApplications,
	long totalTechnologies,
	long totalApplicationTechnologies,
	long totalOperatingSystems,
	long totalDependencies,
	long totalDependencyTypes,
	Map<String, Long> dependenciesByType
) {}
