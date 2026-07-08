package com.project.demo.services;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.project.demo.data.entity.Technology;
import com.project.demo.data.repositories.TechnologyRepo;

@Service
public class TechnologyServices {

	private final TechnologyRepo technologyRepo;

	public TechnologyServices(TechnologyRepo technologyRepo) {
		this.technologyRepo = technologyRepo;
	}

	public List<Technology> getAll() {
		return technologyRepo.findAll();
	}

	public Technology getById(Long id) {
		return technologyRepo.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Technology introuvable"));
	}

	public Technology create(Technology technology) {
		technology.setId(null);
		return technologyRepo.save(technology);
	}

	public Technology update(Long id, Technology technology) {
		getById(id);
		technology.setId(id);
		return technologyRepo.save(technology);
	}

	public void delete(Long id) {
		Technology technology = getById(id);
		technologyRepo.delete(technology);
	}
}
