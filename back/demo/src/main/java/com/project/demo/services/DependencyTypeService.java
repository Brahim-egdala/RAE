package com.project.demo.services;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.demo.auth.UnauthorizedException;
import com.project.demo.auth.UserContext;
import com.project.demo.data.entity.DependencyType;
import com.project.demo.data.repositories.DependencyTypeRepository;
import com.project.demo.dto.DependencyTypeRequest;
import com.project.demo.dto.DependencyTypeResponse;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class DependencyTypeService {

	private final DependencyTypeRepository dependencyTypeRepository;

	@Transactional(readOnly = true)
	public List<DependencyTypeResponse> findAll() {
		return dependencyTypeRepository.findAll().stream()
			.map(this::toResponse)
			.toList();
	}

	@Transactional(readOnly = true)
	public DependencyTypeResponse findById(Long id) {
		return dependencyTypeRepository.findById(id)
			.map(this::toResponse)
			.orElseThrow(() -> new EntityNotFoundException("Type de dépendance non trouvé avec l'identifiant: " + id));
	}

	@Transactional
	public DependencyTypeResponse create(DependencyTypeRequest request) {
		if (!UserContext.hasRole("GLOBAL_ADMIN")) {
			throw new UnauthorizedException("Seul un GLOBAL_ADMIN peut créer des types de dépendance");
		}
		if (dependencyTypeRepository.existsByType(request.type())) {
			throw new IllegalArgumentException("Type de dépendance existe déjà");
		}

		DependencyType dependencyType = DependencyType.builder()
			.type(request.type())
			.build();

		return toResponse(dependencyTypeRepository.save(dependencyType));
	}

	@Transactional
	public DependencyTypeResponse update(Long id, DependencyTypeRequest request) {
		DependencyType dependencyType = dependencyTypeRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Type de dépendance non trouvé avec l'identifiant: " + id));

		if (!dependencyType.getType().equals(request.type()) && dependencyTypeRepository.existsByType(request.type())) {
			throw new IllegalArgumentException("Type de dépendance existe déjà");
		}

		dependencyType.setType(request.type());

		return toResponse(dependencyTypeRepository.save(dependencyType));
	}

	@Transactional
	public void delete(Long id) {
		if (!UserContext.hasRole("GLOBAL_ADMIN")) {
			throw new UnauthorizedException("Seul un GLOBAL_ADMIN peut supprimer des types de dépendance");
		}
		if (!dependencyTypeRepository.existsById(id)) {
			throw new EntityNotFoundException("Type de dépendance non trouvé avec l'identifiant: " + id);
		}
		dependencyTypeRepository.deleteById(id);
	}

	public DependencyTypeResponse toResponse(DependencyType dependencyType) {
		return new DependencyTypeResponse(
			dependencyType.getId(),
			dependencyType.getType()
		);
	}
}
