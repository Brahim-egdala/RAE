package com.project.demo.services;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.project.demo.data.entity.DependencyType;
import com.project.demo.data.repositories.ApplicationRepo;
import com.project.demo.data.repositories.ApplicationTechnologyRepo;
import com.project.demo.data.repositories.DependencyRepository;
import com.project.demo.data.repositories.DependencyTypeRepository;
import com.project.demo.data.repositories.OperatingSystemRepo;
import com.project.demo.data.repositories.OrganizationRepository;
import com.project.demo.data.repositories.TechnologyRepo;
import com.project.demo.data.repositories.UserRepository;
import com.project.demo.dto.DashboardStats;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class DashboardService {

	private final OrganizationRepository organizationRepository;
	private final UserRepository userRepository;
	private final ApplicationRepo applicationRepo;
	private final TechnologyRepo technologyRepo;
	private final ApplicationTechnologyRepo applicationTechnologyRepo;
	private final OperatingSystemRepo operatingSystemRepo;
	private final DependencyRepository dependencyRepository;
	private final DependencyTypeRepository dependencyTypeRepository;

	public DashboardStats getStats() {
		long totalOrganizations = organizationRepository.count();
		long totalUsers = userRepository.count();
		long totalApplications = applicationRepo.count();
		long totalTechnologies = technologyRepo.count();
		long totalApplicationTechnologies = applicationTechnologyRepo.count();
		long totalOperatingSystems = operatingSystemRepo.count();
		long totalDependencies = dependencyRepository.count();
		long totalDependencyTypes = dependencyTypeRepository.count();

		Map<String, Long> dependenciesByType = getDependenciesByType();

		return new DashboardStats(
			totalOrganizations,
			totalUsers,
			totalApplications,
			totalTechnologies,
			totalApplicationTechnologies,
			totalOperatingSystems,
			totalDependencies,
			totalDependencyTypes,
			dependenciesByType
		);
	}

	private Map<String, Long> getDependenciesByType() {
		Map<String, Long> result = new LinkedHashMap<>();
		for (DependencyType type : dependencyTypeRepository.findAll()) {
			long count = dependencyRepository.findByDependencyTypeId(type.getId()).size();
			result.put(type.getType(), count);
		}
		return result;
	}
}
