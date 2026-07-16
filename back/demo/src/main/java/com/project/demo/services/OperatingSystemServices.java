package com.project.demo.services;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.project.demo.auth.UnauthorizedException;
import com.project.demo.auth.UserContext;
import com.project.demo.data.entity.OperatingSystem;
import com.project.demo.data.repositories.OperatingSystemRepo;

@Service
public class OperatingSystemServices {

	private final OperatingSystemRepo operatingSystemRepo;

	public OperatingSystemServices(OperatingSystemRepo operatingSystemRepo) {
		this.operatingSystemRepo = operatingSystemRepo;
	}

	@Transactional(readOnly = true)
	public List<OperatingSystem> getAll() {
		return operatingSystemRepo.findAll();
	}

	@Transactional(readOnly = true)
	public OperatingSystem getById(Long id) {
		return operatingSystemRepo.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Operating system introuvable"));
	}

	@Transactional
	public OperatingSystem create(OperatingSystem operatingSystem) {
		if (!UserContext.hasRole("GLOBAL_ADMIN")) {
			throw new UnauthorizedException("Seul un GLOBAL_ADMIN peut créer des systèmes d'exploitation");
		}
		operatingSystem.setId(null);
		return operatingSystemRepo.save(operatingSystem);
	}

	@Transactional
	public OperatingSystem update(Long id, OperatingSystem operatingSystem) {
		if (!UserContext.hasRole("GLOBAL_ADMIN")) {
			throw new UnauthorizedException("Seul un GLOBAL_ADMIN peut modifier des systèmes d'exploitation");
		}
		getById(id);
		operatingSystem.setId(id);
		return operatingSystemRepo.save(operatingSystem);
	}

	@Transactional
	public void delete(Long id) {
		if (!UserContext.hasRole("GLOBAL_ADMIN")) {
			throw new UnauthorizedException("Seul un GLOBAL_ADMIN peut supprimer des systèmes d'exploitation");
		}
		OperatingSystem operatingSystem = getById(id);
		operatingSystemRepo.delete(operatingSystem);
	}
}
