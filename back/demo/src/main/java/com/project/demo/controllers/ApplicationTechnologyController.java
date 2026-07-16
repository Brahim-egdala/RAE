package com.project.demo.controllers;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.UserContext;
import com.project.demo.data.entity.ApplicationTechnology;
import com.project.demo.services.ApplicationTechnologyServices;

@RestController
@RequestMapping("/api/application-technologies")
public class ApplicationTechnologyController {

	private final ApplicationTechnologyServices applicationTechnologyServices;

	public ApplicationTechnologyController(ApplicationTechnologyServices applicationTechnologyServices) {
		this.applicationTechnologyServices = applicationTechnologyServices;
	}

	@GetMapping
	public List<ApplicationTechnology> getAll() {
		return applicationTechnologyServices.getAll(UserContext.currentUser());
	}

	@GetMapping("/{applicationId}/{technologyId}")
	public ApplicationTechnology getById(@PathVariable Long applicationId,
			@PathVariable Long technologyId) {
		return applicationTechnologyServices.getById(applicationId, technologyId, UserContext.currentUser());
	}

	@GetMapping("/application/{applicationId}")
	public List<ApplicationTechnology> getByApplicationId(@PathVariable Long applicationId) {
		return applicationTechnologyServices.getByApplicationId(applicationId, UserContext.currentUser());
	}

	@GetMapping("/technology/{technologyId}")
	public List<ApplicationTechnology> getByTechnologyId(@PathVariable Long technologyId) {
		return applicationTechnologyServices.getByTechnologyId(technologyId, UserContext.currentUser());
	}

	@PostMapping
	public ResponseEntity<ApplicationTechnology> create(@RequestBody ApplicationTechnology applicationTechnology) {
		ApplicationTechnology created = applicationTechnologyServices.create(applicationTechnology, UserContext.currentUser());
		return ResponseEntity.status(HttpStatus.CREATED).body(created);
	}

	@PutMapping("/{applicationId}/{technologyId}")
	public ApplicationTechnology update(@PathVariable Long applicationId,
			@PathVariable Long technologyId,
			@RequestBody ApplicationTechnology applicationTechnology) {
		return applicationTechnologyServices.update(applicationId, technologyId, applicationTechnology, UserContext.currentUser());
	}

	@DeleteMapping("/{applicationId}/{technologyId}")
	public ResponseEntity<Void> delete(@PathVariable Long applicationId,
			@PathVariable Long technologyId) {
		applicationTechnologyServices.delete(applicationId, technologyId, UserContext.currentUser());
		return ResponseEntity.noContent().build();
	}
}
