package com.project.demo.services;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.project.demo.data.entity.Application;
import com.project.demo.data.entity.OperatingSystem;
import com.project.demo.data.entity.Organization;
import com.project.demo.data.repositories.ApplicationRepo;
import com.project.demo.data.repositories.OperatingSystemRepo;
import com.project.demo.data.repositories.OrganizationRepository;
import com.project.demo.dto.ApplicationRequest;

import jakarta.persistence.EntityNotFoundException;

@Service
public class ApplicaationServices {

	private final ApplicationRepo applicationRepo;
	private final OrganizationRepository organizationRepository;
	private final OperatingSystemRepo operatingSystemRepo;

	public ApplicaationServices(ApplicationRepo applicationRepo, OrganizationRepository organizationRepository, OperatingSystemRepo operatingSystemRepo) {
		this.applicationRepo = applicationRepo;
		this.organizationRepository = organizationRepository;
		this.operatingSystemRepo = operatingSystemRepo;
	}

	public List<Application> getAll() {
		return applicationRepo.findAll();
	}

	public Application getById(Long id) {
		return applicationRepo.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application introuvable"));
	}

	@Transactional
	public Application create(ApplicationRequest request) {
		Application application = toEntity(request);
		application.setId(null);
		return applicationRepo.save(application);
	}

	@Transactional
	public Application update(Long id, ApplicationRequest request) {
		getById(id);
		Application application = toEntity(request);
		application.setId(id);
		return applicationRepo.save(application);
	}

	public void delete(Long id) {
		Application application = getById(id);
		applicationRepo.delete(application);
	}

	private Application toEntity(ApplicationRequest request) {
		Organization organization = organizationRepository.findById(request.organizationId())
			.orElseThrow(() -> new EntityNotFoundException("Organisation introuvable avec l'identifiant : " + request.organizationId()));

		Application application = new Application();
		application.setName(request.name());
		application.setDescription(request.description());
		application.setStatus(request.status());
		application.setHostingEnvironment(request.hostingEnvironment());
		application.setStartDate(request.startDate());
		application.setCriticality(request.criticality());
		application.setCode(request.code());
		application.setProductionDate(request.productionDate());
		application.setLogoUrl(request.logoUrl());
		application.setOrganization(organization);

		if (request.operatingSystemId() != null) {
			OperatingSystem operatingSystem = operatingSystemRepo.findById(request.operatingSystemId())
				.orElseThrow(() -> new EntityNotFoundException("Système d'exploitation introuvable avec l'identifiant : " + request.operatingSystemId()));
			application.setOperatingSystem(operatingSystem);
		}
		return application;
	}
}
