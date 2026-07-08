package com.project.demo.services;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.demo.data.entity.Organization;
import com.project.demo.data.repositories.OrganizationRepository;
import com.project.demo.dto.OrganizationRequest;
import com.project.demo.dto.OrganizationResponse;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OrganizationService {

	private final OrganizationRepository organizationRepository;

	public List<OrganizationResponse> findAll() {
		return organizationRepository.findAll().stream()
			.map(organization -> toResponse(organization))
			.toList();
	}

	public OrganizationResponse findById(Long id) {
		return organizationRepository.findById(id)
			.map(organization -> toResponse(organization))
			.orElseThrow(() -> new EntityNotFoundException("Organisation introuvable avec l'identifiant : " + id));
	}

	@Transactional
	public OrganizationResponse create(OrganizationRequest request) {
		if (organizationRepository.existsByName(request.name())) {
			throw new IllegalArgumentException("Nom d'organisation déjà existant");
		}

		Organization organization = Organization.builder()
			.name(request.name())
			.description(request.description())
			.build();

		return toResponse(organizationRepository.save(organization));
	}

	@Transactional
	public OrganizationResponse update(Long id, OrganizationRequest request) {
		Organization organization = organizationRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Organisation introuvable avec l'identifiant : " + id));

		organization.setName(request.name());
		organization.setDescription(request.description());

		return toResponse(organizationRepository.save(organization));
	}

	@Transactional
	public void delete(Long id) {
		if (!organizationRepository.existsById(id)) {
			throw new EntityNotFoundException("Organisation introuvable avec l'identifiant : " + id);
		}
		organizationRepository.deleteById(id);
	}

	public OrganizationResponse toResponse(Organization organization) {
		return new OrganizationResponse(
			organization.getId(),
			organization.getName(),
			organization.getDescription()
		);
	}
}
