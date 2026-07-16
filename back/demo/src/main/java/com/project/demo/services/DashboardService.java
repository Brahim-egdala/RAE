package com.project.demo.services;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.demo.auth.UserContext;
import com.project.demo.data.entity.User;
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
@Transactional(readOnly = true)
public class DashboardService {

	private final OrganizationRepository organizationRepository;
	private final UserRepository userRepository;
	private final ApplicationRepo applicationRepo;
	private final TechnologyRepo technologyRepo;
	private final ApplicationTechnologyRepo applicationTechnologyRepo;
	private final OperatingSystemRepo operatingSystemRepo;
	private final DependencyRepository dependencyRepository;
	private final DependencyTypeRepository dependencyTypeRepository;

	public DashboardStats getStats(User currentUser) {
		long totalOrganizations;
		long activeOrganizations;
		long inactiveOrganizations;
		long totalUsers;
		long totalApplications;
		long activeApplications;

		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			totalOrganizations = organizationRepository.count();
			activeOrganizations = organizationRepository.countByActive(true);
			inactiveOrganizations = organizationRepository.countByActive(false);
			totalUsers = userRepository.count();
			totalApplications = applicationRepo.count();
			activeApplications = applicationRepo.countByStatus("ACTIVE");
		} else {
			totalOrganizations = 0;
			activeOrganizations = 0;
			inactiveOrganizations = 0;
			Long orgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			if (orgId != null) {
				totalUsers = userRepository.countByOrganizationId(orgId);
				totalApplications = applicationRepo.countByOrganizationId(orgId);
				activeApplications = applicationRepo.countByOrganizationIdAndStatus(orgId, "ACTIVE");
			} else {
				totalUsers = 0;
				totalApplications = 0;
				activeApplications = 0;
			}
		}

		long totalTechnologies = technologyRepo.count();
		long totalApplicationTechnologies = applicationTechnologyRepo.count();
		long totalOperatingSystems = operatingSystemRepo.count();
		long totalDependencies = dependencyRepository.count();
		long totalDependencyTypes = dependencyTypeRepository.count();

		Map<String, Long> dependenciesByType = getDependenciesByType();

		return new DashboardStats(
			totalOrganizations,
			activeOrganizations,
			inactiveOrganizations,
			totalUsers,
			totalApplications,
			activeApplications,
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
		List<Object[]> counts = dependencyRepository.countByDependencyType();
		for (Object[] row : counts) {
			String type = (String) row[0];
			Long count = ((Number) row[1]).longValue();
			result.put(type, count);
		}
		return result;
	}
}
