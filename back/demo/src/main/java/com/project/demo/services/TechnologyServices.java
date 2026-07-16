package com.project.demo.services;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.project.demo.auth.UnauthorizedException;
import com.project.demo.auth.UserContext;
import com.project.demo.data.entity.Technology;
import com.project.demo.data.repositories.TechnologyRepo;

@Service
public class TechnologyServices {

	private final TechnologyRepo technologyRepo;

	public TechnologyServices(TechnologyRepo technologyRepo) {
		this.technologyRepo = technologyRepo;
	}

	@Transactional(readOnly = true)
	public List<Technology> getAll() {
		return technologyRepo.findAll();
	}

	@Transactional(readOnly = true)
	public Technology getById(Long id) {
		return technologyRepo.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Technology introuvable"));
	}

	@Transactional
	public Technology create(Technology technology) {
		if (!UserContext.hasRole("GLOBAL_ADMIN")) {
			throw new UnauthorizedException("Seul un GLOBAL_ADMIN peut créer des technologies");
		}
		technology.setId(null);
		return technologyRepo.save(technology);
	}

	@Transactional
	public Technology update(Long id, Technology technology) {
		if (!UserContext.hasRole("GLOBAL_ADMIN")) {
			throw new UnauthorizedException("Seul un GLOBAL_ADMIN peut modifier des technologies");
		}
		getById(id);
		technology.setId(id);
		return technologyRepo.save(technology);
	}

	@Transactional
	public void delete(Long id) {
		if (!UserContext.hasRole("GLOBAL_ADMIN")) {
			throw new UnauthorizedException("Seul un GLOBAL_ADMIN peut supprimer des technologies");
		}
		Technology technology = getById(id);
		technologyRepo.delete(technology);
	}
}
