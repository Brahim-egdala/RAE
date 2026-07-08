package com.project.demo.services;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.demo.data.entity.Dependency;
import com.project.demo.data.entity.DependencyType;
import com.project.demo.data.repositories.DependencyRepository;
import com.project.demo.data.repositories.DependencyTypeRepository;
import com.project.demo.dto.DependencyRequest;
import com.project.demo.dto.DependencyResponse;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class DependencyService {

	private final DependencyRepository dependencyRepository;
	private final DependencyTypeRepository dependencyTypeRepository;
	private final EntityManager entityManager;

	public List<DependencyResponse> findAll() {
		return dependencyRepository.findAll().stream()
			.map(this::toResponse)
			.toList();
	}

	public DependencyResponse findById(Long id) {
		return dependencyRepository.findById(id)
			.map(this::toResponse)
			.orElseThrow(() -> new EntityNotFoundException("Dependency not found with id: " + id));
	}

	@Transactional
	public DependencyResponse create(DependencyRequest request) {
		DependencyType dependencyType = null;
		if (request.dependencyTypeId() != null) {
			dependencyType = dependencyTypeRepository.findById(request.dependencyTypeId())
				.orElseThrow(() -> new EntityNotFoundException("Type de dépendance non trouvé avec l'identifiant: " + request.dependencyTypeId()));
		}

		Dependency dependency = Dependency.builder()
			.sourceApplication(entityManager.getReference(com.project.demo.data.entity.Application.class, request.sourceApplicationId()))
			.targetApplication(entityManager.getReference(com.project.demo.data.entity.Application.class, request.targetApplicationId()))
			.dependencyType(dependencyType)
			.build();

		return toResponse(dependencyRepository.save(dependency));
	}

	@Transactional
	public DependencyResponse update(Long id, DependencyRequest request) {
		Dependency dependency = dependencyRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Dépendance non trouvée avec l'identifiant: " + id));

		DependencyType dependencyType = dependency.getDependencyType();
		if (request.dependencyTypeId() != null) {
			dependencyType = dependencyTypeRepository.findById(request.dependencyTypeId())
				.orElseThrow(() -> new EntityNotFoundException("Type de dépendance non trouvé avec l'identifiant: " + request.dependencyTypeId()));
		} else {
			dependencyType = null;
		}

		dependency.setSourceApplication(entityManager.getReference(com.project.demo.data.entity.Application.class, request.sourceApplicationId()));
		dependency.setTargetApplication(entityManager.getReference(com.project.demo.data.entity.Application.class, request.targetApplicationId()));
		dependency.setDependencyType(dependencyType);

		return toResponse(dependencyRepository.save(dependency));
	}

	@Transactional
	public void delete(Long id) {
		if (!dependencyRepository.existsById(id)) {
			throw new EntityNotFoundException("Dépendance non trouvée avec l'identifiant: " + id);
		}
		dependencyRepository.deleteById(id);
	}

	public DependencyResponse toResponse(Dependency dependency) {
		return new DependencyResponse(
			dependency.getId(),
			dependency.getSourceApplication().getId(),
			dependency.getTargetApplication().getId(),
			dependency.getDependencyType() != null ? dependency.getDependencyType().getId() : null
		);
	}
}
