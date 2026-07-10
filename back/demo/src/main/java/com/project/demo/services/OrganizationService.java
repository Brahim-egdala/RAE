package com.project.demo.services;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.demo.auth.UnauthorizedException;
import com.project.demo.data.entity.Organization;
import com.project.demo.data.entity.User;
import com.project.demo.data.repositories.OrganizationRepository;
import com.project.demo.dto.OrganizationRequest;
import com.project.demo.dto.OrganizationResponse;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OrganizationService {

	private final OrganizationRepository organizationRepository;

	@Transactional(readOnly = true)
	public Page<OrganizationResponse> findAll(Pageable pageable) {
		return organizationRepository.findAll(pageable)
			.map(this::toResponse);
	}

	@Transactional(readOnly = true)
	public OrganizationResponse findById(Long id) {
		return organizationRepository.findById(id)
			.map(organization -> toResponse(organization))
			.orElseThrow(() -> new EntityNotFoundException("Organisation introuvable avec l'identifiant : " + id));
	}

	@Transactional
	public OrganizationResponse create(OrganizationRequest request, User currentUser) {
		if (!"GLOBAL_ADMIN".equals(currentUser.getRole())) {
			throw new UnauthorizedException("Seul un GLOBAL_ADMIN peut créer des organisations");
		}
		if (organizationRepository.existsByName(request.name())) {
			throw new IllegalArgumentException("Nom d'organisation déjà existant");
		}

		Organization organization = Organization.builder()
			.name(request.name())
			.description(request.description())
			.active(true)
			.build();

		return toResponse(organizationRepository.save(organization));
	}

	@Transactional
	public OrganizationResponse update(Long id, OrganizationRequest request, User currentUser) {
		if (!"GLOBAL_ADMIN".equals(currentUser.getRole())) {
			throw new UnauthorizedException("Seul un GLOBAL_ADMIN peut modifier des organisations");
		}
		Organization organization = organizationRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Organisation introuvable avec l'identifiant : " + id));

		if (organizationRepository.existsByNameAndIdNot(request.name(), id)) {
			throw new IllegalArgumentException("Nom d'organisation déjà utilisé");
		}

		organization.setName(request.name());
		organization.setDescription(request.description());

		return toResponse(organizationRepository.save(organization));
	}

	@Transactional
	public void activate(Long id, User currentUser) {
		if (!"GLOBAL_ADMIN".equals(currentUser.getRole())) {
			throw new UnauthorizedException("Seul un GLOBAL_ADMIN peut activer des organisations");
		}
		Organization organization = organizationRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Organisation introuvable avec l'identifiant : " + id));
		organization.setActive(true);
		organizationRepository.save(organization);
	}

	@Transactional
	public void deactivate(Long id, User currentUser) {
		if (!"GLOBAL_ADMIN".equals(currentUser.getRole())) {
			throw new UnauthorizedException("Seul un GLOBAL_ADMIN peut désactiver des organisations");
		}
		Organization organization = organizationRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Organisation introuvable avec l'identifiant : " + id));
		organization.setActive(false);
		organizationRepository.save(organization);
	}

	@Transactional
	public void delete(Long id, User currentUser) {
		if (!"GLOBAL_ADMIN".equals(currentUser.getRole())) {
			throw new UnauthorizedException("Seul un GLOBAL_ADMIN peut supprimer des organisations");
		}
		if (!organizationRepository.existsById(id)) {
			throw new EntityNotFoundException("Organisation introuvable avec l'identifiant : " + id);
		}
		organizationRepository.deleteById(id);
	}

	@Transactional(readOnly = true)
	public Page<OrganizationResponse> search(String q, Pageable pageable) {
		return organizationRepository.findByNameContainingIgnoreCase(q, pageable)
			.map(this::toResponse);
	}

	public OrganizationResponse toResponse(Organization organization) {
		return new OrganizationResponse(
			organization.getId(),
			organization.getName(),
			organization.getDescription(),
			organization.isActive()
		);
	}
}
