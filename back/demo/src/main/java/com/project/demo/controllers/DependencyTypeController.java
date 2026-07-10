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
import com.project.demo.dto.DependencyTypeRequest;
import com.project.demo.dto.DependencyTypeResponse;
import com.project.demo.services.DependencyTypeService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/dependency-types")
public class DependencyTypeController {

	private final DependencyTypeService dependencyTypeService;
	private final AuthSession authSession;

	public DependencyTypeController(DependencyTypeService dependencyTypeService, AuthSession authSession) {
		this.dependencyTypeService = dependencyTypeService;
		this.authSession = authSession;
	}

	@GetMapping
	public ResponseEntity<List<DependencyTypeResponse>> findAll(@RequestHeader("X-Auth-Token") String token) {
		authSession.getUser(token);
		return ResponseEntity.ok(dependencyTypeService.findAll());
	}

	@GetMapping("/{id}")
	public ResponseEntity<DependencyTypeResponse> findById(@PathVariable Long id,
			@RequestHeader("X-Auth-Token") String token) {
		authSession.getUser(token);
		return ResponseEntity.ok(dependencyTypeService.findById(id));
	}

	@PostMapping
	public ResponseEntity<DependencyTypeResponse> create(@Valid @RequestBody DependencyTypeRequest request,
			@RequestHeader("X-Auth-Token") String token) {
		authSession.getUser(token);
		return ResponseEntity.status(HttpStatus.CREATED).body(dependencyTypeService.create(request));
	}

	@PutMapping("/{id}")
	public ResponseEntity<DependencyTypeResponse> update(@PathVariable Long id,
			@Valid @RequestBody DependencyTypeRequest request,
			@RequestHeader("X-Auth-Token") String token) {
		authSession.getUser(token);
		return ResponseEntity.ok(dependencyTypeService.update(id, request));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id,
			@RequestHeader("X-Auth-Token") String token) {
		authSession.getUser(token);
		dependencyTypeService.delete(id);
		return ResponseEntity.noContent().build();
	}
}
