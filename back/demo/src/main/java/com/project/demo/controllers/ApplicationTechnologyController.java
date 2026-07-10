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
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.AuthSession;
import com.project.demo.data.entity.ApplicationTechnology;
import com.project.demo.services.ApplicationTechnologyServices;

@RestController
@RequestMapping("/api/application-technologies")
public class ApplicationTechnologyController {

	private final ApplicationTechnologyServices applicationTechnologyServices;
	private final AuthSession authSession;

	public ApplicationTechnologyController(ApplicationTechnologyServices applicationTechnologyServices, AuthSession authSession) {
		this.applicationTechnologyServices = applicationTechnologyServices;
		this.authSession = authSession;
	}

	@GetMapping
	public List<ApplicationTechnology> getAll(@RequestHeader("X-Auth-Token") String token) {
		return applicationTechnologyServices.getAll(authSession.getUser(token));
	}

	@GetMapping("/{applicationId}/{technologyId}")
	public ApplicationTechnology getById(@PathVariable Long applicationId,
			@PathVariable Long technologyId,
			@RequestHeader("X-Auth-Token") String token) {
		return applicationTechnologyServices.getById(applicationId, technologyId, authSession.getUser(token));
	}

	@GetMapping("/application/{applicationId}")
	public List<ApplicationTechnology> getByApplicationId(@PathVariable Long applicationId,
			@RequestHeader("X-Auth-Token") String token) {
		return applicationTechnologyServices.getByApplicationId(applicationId, authSession.getUser(token));
	}

	@GetMapping("/technology/{technologyId}")
	public List<ApplicationTechnology> getByTechnologyId(@PathVariable Long technologyId,
			@RequestHeader("X-Auth-Token") String token) {
		return applicationTechnologyServices.getByTechnologyId(technologyId, authSession.getUser(token));
	}

	@PostMapping
	public ResponseEntity<ApplicationTechnology> create(@RequestBody ApplicationTechnology applicationTechnology,
			@RequestHeader("X-Auth-Token") String token) {
		ApplicationTechnology created = applicationTechnologyServices.create(applicationTechnology, authSession.getUser(token));
		return ResponseEntity.status(HttpStatus.CREATED).body(created);
	}

	@PutMapping("/{applicationId}/{technologyId}")
	public ApplicationTechnology update(@PathVariable Long applicationId,
			@PathVariable Long technologyId,
			@RequestBody ApplicationTechnology applicationTechnology,
			@RequestHeader("X-Auth-Token") String token) {
		return applicationTechnologyServices.update(applicationId, technologyId, applicationTechnology, authSession.getUser(token));
	}

	@DeleteMapping("/{applicationId}/{technologyId}")
	public ResponseEntity<Void> delete(@PathVariable Long applicationId,
			@PathVariable Long technologyId,
			@RequestHeader("X-Auth-Token") String token) {
		applicationTechnologyServices.delete(applicationId, technologyId, authSession.getUser(token));
		return ResponseEntity.noContent().build();
	}
}
