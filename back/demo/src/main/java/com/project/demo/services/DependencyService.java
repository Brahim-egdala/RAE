package com.project.demo.services;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.project.demo.auth.UnauthorizedException;
import com.project.demo.data.entity.Application;
import com.project.demo.data.entity.Dependency;
import com.project.demo.data.entity.DependencyType;
import com.project.demo.data.entity.User;
import com.project.demo.data.repositories.ApplicationRepo;
import com.project.demo.data.repositories.DependencyRepository;
import com.project.demo.data.repositories.DependencyTypeRepository;
import com.project.demo.dto.DependencyRequest;
import com.project.demo.dto.DependencyResponse;

import jakarta.persistence.EntityNotFoundException;

@Service
public class DependencyService {

	private final DependencyRepository dependencyRepository;
	private final DependencyTypeRepository dependencyTypeRepository;
	private final ApplicationRepo applicationRepo;

	public DependencyService(DependencyRepository dependencyRepository,
			DependencyTypeRepository dependencyTypeRepository,
			ApplicationRepo applicationRepo) {
		this.dependencyRepository = dependencyRepository;
		this.dependencyTypeRepository = dependencyTypeRepository;
		this.applicationRepo = applicationRepo;
	}

	@Transactional(readOnly = true)
	public List<DependencyResponse> findAll(User currentUser) {
		if ("GLOBAL_ADMIN".equals(currentUser.getRole())) {
			return dependencyRepository.findAllWithJoins().stream()
				.map(this::toResponse)
				.toList();
		}
		Long orgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
		if (orgId == null) {
			return List.of();
		}
		return dependencyRepository.findByOrganizationId(orgId).stream()
			.map(this::toResponse)
			.toList();
	}

	@Transactional(readOnly = true)
	public Page<DependencyResponse> findAll(User currentUser, Pageable pageable) {
		if ("GLOBAL_ADMIN".equals(currentUser.getRole())) {
			return dependencyRepository.findAll(pageable).map(this::toResponse);
		}
		Long orgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
		if (orgId == null) {
			return Page.empty();
		}
		List<DependencyResponse> all = dependencyRepository.findByOrganizationId(orgId).stream()
			.map(this::toResponse)
			.toList();
		int start = (int) pageable.getOffset();
		int end = Math.min(start + pageable.getPageSize(), all.size());
		List<DependencyResponse> pageContent = start < all.size() ? all.subList(start, end) : List.of();
		return new org.springframework.data.domain.PageImpl<>(pageContent, pageable, all.size());
	}

	@Transactional(readOnly = true)
	public DependencyResponse findById(Long id, User currentUser) {
		Dependency dependency = dependencyRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Dependency not found with id: " + id));
		checkDependencyAccess(dependency, currentUser);
		return toResponse(dependency);
	}

	@Transactional
	public List<DependencyResponse> createBatch(List<DependencyRequest> requests, User currentUser) {
		return requests.stream()
			.map(req -> create(req, currentUser))
			.toList();
	}

	@Transactional(readOnly = true)
	public List<DependencyResponse> findBySourceApplicationId(Long appId, User currentUser) {
		List<Dependency> deps = dependencyRepository.findBySourceApplicationId(appId);
		return deps.stream()
			.filter(d -> canAccess(d, currentUser))
			.map(this::toResponse)
			.toList();
	}

	@Transactional(readOnly = true)
	public List<DependencyResponse> findByTargetApplicationId(Long appId, User currentUser) {
		List<Dependency> deps = dependencyRepository.findByTargetApplicationId(appId);
		return deps.stream()
			.filter(d -> canAccess(d, currentUser))
			.map(this::toResponse)
			.toList();
	}

	@Transactional
	public DependencyResponse create(DependencyRequest request, User currentUser) {
		checkAppAccess(request.sourceApplicationId(), currentUser);
		checkAppAccess(request.targetApplicationId(), currentUser);

		DependencyType dependencyType = null;
		if (request.dependencyTypeId() != null) {
			dependencyType = dependencyTypeRepository.findById(request.dependencyTypeId())
				.orElseThrow(() -> new EntityNotFoundException("Type de dépendance non trouvé avec l'identifiant: " + request.dependencyTypeId()));
		}

		Application source = applicationRepo.findById(request.sourceApplicationId())
			.orElseThrow(() -> new EntityNotFoundException("Application source introuvable: " + request.sourceApplicationId()));
		Application target = applicationRepo.findById(request.targetApplicationId())
			.orElseThrow(() -> new EntityNotFoundException("Application cible introuvable: " + request.targetApplicationId()));

		Dependency dependency = Dependency.builder()
			.sourceApplication(source)
			.targetApplication(target)
			.dependencyType(dependencyType)
			.relationshipType(request.relationshipType())
			.description(request.description())
			.build();

		return toResponse(dependencyRepository.save(dependency));
	}

	@Transactional
	public DependencyResponse update(Long id, DependencyRequest request, User currentUser) {
		Dependency dependency = dependencyRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Dépendance non trouvée avec l'identifiant: " + id));
		checkDependencyAccess(dependency, currentUser);
		checkAppAccess(request.sourceApplicationId(), currentUser);
		checkAppAccess(request.targetApplicationId(), currentUser);

		DependencyType dependencyType = dependency.getDependencyType();
		if (request.dependencyTypeId() != null) {
			dependencyType = dependencyTypeRepository.findById(request.dependencyTypeId())
				.orElseThrow(() -> new EntityNotFoundException("Type de dépendance non trouvé avec l'identifiant: " + request.dependencyTypeId()));
		} else {
			dependencyType = null;
		}

		Application source = applicationRepo.findById(request.sourceApplicationId())
			.orElseThrow(() -> new EntityNotFoundException("Application source introuvable: " + request.sourceApplicationId()));
		Application target = applicationRepo.findById(request.targetApplicationId())
			.orElseThrow(() -> new EntityNotFoundException("Application cible introuvable: " + request.targetApplicationId()));
		dependency.setSourceApplication(source);
		dependency.setTargetApplication(target);
		dependency.setDependencyType(dependencyType);
		dependency.setRelationshipType(request.relationshipType());
		dependency.setDescription(request.description());

		return toResponse(dependencyRepository.save(dependency));
	}

	@Transactional
	public void delete(Long id, User currentUser) {
		Dependency dependency = dependencyRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Dépendance non trouvée avec l'identifiant: " + id));
		checkDependencyAccess(dependency, currentUser);
		dependencyRepository.deleteById(id);
	}

	@Transactional
	public void deleteBySourceApplicationId(Long appId, User currentUser) {
		checkAppAccess(appId, currentUser);
		List<Dependency> deps = dependencyRepository.findBySourceApplicationId(appId);
		deps.forEach(d -> checkDependencyAccess(d, currentUser));
		dependencyRepository.deleteAll(deps);
	}

	private void checkAppAccess(Long appId, User currentUser) {
		if ("GLOBAL_ADMIN".equals(currentUser.getRole())) {
			return;
		}
		Long orgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
		if (orgId == null) {
			throw new UnauthorizedException("Vous n'êtes rattaché à aucune organisation");
		}
		Application app = applicationRepo.findById(appId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application introuvable"));
		if (app.getOrganization() == null || !orgId.equals(app.getOrganization().getId())) {
			throw new UnauthorizedException("Vous ne pouvez accéder qu'aux données de votre organisation");
		}
	}

	private void checkDependencyAccess(Dependency dependency, User currentUser) {
		if ("GLOBAL_ADMIN".equals(currentUser.getRole())) {
			return;
		}
		Long orgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
		if (orgId == null || !isOrgDependency(dependency, orgId)) {
			throw new UnauthorizedException("Vous ne pouvez accéder qu'aux données de votre organisation");
		}
	}

	private boolean isOrgDependency(Dependency d, Long orgId) {
		return (d.getSourceApplication().getOrganization() != null
				&& orgId.equals(d.getSourceApplication().getOrganization().getId()))
			|| (d.getTargetApplication().getOrganization() != null
				&& orgId.equals(d.getTargetApplication().getOrganization().getId()));
	}

	private boolean canAccess(Dependency d, User currentUser) {
		if ("GLOBAL_ADMIN".equals(currentUser.getRole())) {
			return true;
		}
		Long orgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
		return orgId != null && isOrgDependency(d, orgId);
	}

	public DependencyResponse toResponse(Dependency dependency) {
		return new DependencyResponse(
			dependency.getId(),
			dependency.getSourceApplication().getId(),
			dependency.getSourceApplication().getName(),
			dependency.getTargetApplication().getId(),
			dependency.getTargetApplication().getName(),
			dependency.getDependencyType() != null ? dependency.getDependencyType().getId() : null,
			dependency.getRelationshipType(),
			dependency.getDescription()
		);
	}
}
