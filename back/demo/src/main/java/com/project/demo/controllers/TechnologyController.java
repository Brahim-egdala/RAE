package com.project.demo.controllers;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.UserContext;
import com.project.demo.data.entity.Technology;
import com.project.demo.services.TechnologyServices;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/technologies")
public class TechnologyController {

	private final TechnologyServices technologyServices;

	public TechnologyController(TechnologyServices technologyServices) {
		this.technologyServices = technologyServices;
	}

	@GetMapping
	public List<Technology> getAll() {
		UserContext.currentUser();
		return technologyServices.getAll();
	}

	@GetMapping("/{id}")
	public Technology getById(@PathVariable Long id) {
		UserContext.currentUser();
		return technologyServices.getById(id);
	}

	@PreAuthorize("hasRole('GLOBAL_ADMIN')")
	@PostMapping
	public ResponseEntity<Technology> create(@Valid @RequestBody Technology technology) {
		Technology createdTechnology = technologyServices.create(technology);
		return ResponseEntity.status(HttpStatus.CREATED).body(createdTechnology);
	}

	@PreAuthorize("hasRole('GLOBAL_ADMIN')")
	@PutMapping("/{id}")
	public Technology update(@PathVariable Long id, @Valid @RequestBody Technology technology) {
		return technologyServices.update(id, technology);
	}

	@PreAuthorize("hasRole('GLOBAL_ADMIN')")
	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id) {
		technologyServices.delete(id);
		return ResponseEntity.noContent().build();
	}
}
