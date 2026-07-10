package com.project.demo.dto;

import java.util.Map;

public record DashboardStats(
	long totalOrganizations,
	long activeOrganizations,
	long inactiveOrganizations,
	long totalUsers,
	long totalApplications,
	long activeApplications,
	long totalTechnologies,
	long totalApplicationTechnologies,
	long totalOperatingSystems,
	long totalDependencies,
	long totalDependencyTypes,
	Map<String, Long> dependenciesByType
) {}
