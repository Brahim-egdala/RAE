package com.project.demo.controllers;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.UserContext;
import com.project.demo.dto.DependencyRequest;
import com.project.demo.dto.DependencyResponse;
import com.project.demo.services.DependencyService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/dependencies")
public class DependencyController {

	private final DependencyService dependencyService;

	public DependencyController(DependencyService dependencyService) {
		this.dependencyService = dependencyService;
	}

	@GetMapping
	public ResponseEntity<List<DependencyResponse>> findAll(
			@RequestParam(required = false, defaultValue = "0") int page,
			@RequestParam(required = false, defaultValue = "50") int size) {
		Page<DependencyResponse> result = dependencyService.findAll(UserContext.currentUser(), PageRequest.of(page, Math.min(size, 1000)));
		return ResponseEntity.ok(result.getContent());
	}

	@GetMapping("/{id}")
	public ResponseEntity<DependencyResponse> findById(@PathVariable Long id) {
		return ResponseEntity.ok(dependencyService.findById(id, UserContext.currentUser()));
	}

	@GetMapping("/by-source/{appId}")
	public ResponseEntity<List<DependencyResponse>> findBySourceApp(@PathVariable Long appId) {
		return ResponseEntity.ok(dependencyService.findBySourceApplicationId(appId, UserContext.currentUser()));
	}

	@GetMapping("/by-target/{appId}")
	public ResponseEntity<List<DependencyResponse>> findByTargetApp(@PathVariable Long appId) {
		return ResponseEntity.ok(dependencyService.findByTargetApplicationId(appId, UserContext.currentUser()));
	}

	@PostMapping
	public ResponseEntity<DependencyResponse> create(@Valid @RequestBody DependencyRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(dependencyService.create(request, UserContext.currentUser()));
	}

	@PostMapping("/batch")
	public ResponseEntity<List<DependencyResponse>> createBatch(@Valid @RequestBody List<DependencyRequest> requests) {
		return ResponseEntity.status(HttpStatus.CREATED).body(dependencyService.createBatch(requests, UserContext.currentUser()));
	}

	@PutMapping("/{id}")
	public ResponseEntity<DependencyResponse> update(@PathVariable Long id,
			@Valid @RequestBody DependencyRequest request) {
		return ResponseEntity.ok(dependencyService.update(id, request, UserContext.currentUser()));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id) {
		dependencyService.delete(id, UserContext.currentUser());
		return ResponseEntity.noContent().build();
	}

	@DeleteMapping("/by-source/{appId}")
	public ResponseEntity<Void> deleteBySourceApp(@PathVariable Long appId) {
		dependencyService.deleteBySourceApplicationId(appId, UserContext.currentUser());
		return ResponseEntity.noContent().build();
	}
}
