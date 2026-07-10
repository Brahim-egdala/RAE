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
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.AuthSession;
import com.project.demo.dto.DependencyRequest;
import com.project.demo.dto.DependencyResponse;
import com.project.demo.services.DependencyService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/dependencies")
public class DependencyController {

	private final DependencyService dependencyService;
	private final AuthSession authSession;

	public DependencyController(DependencyService dependencyService, AuthSession authSession) {
		this.dependencyService = dependencyService;
		this.authSession = authSession;
	}

	@GetMapping
	public ResponseEntity<List<DependencyResponse>> findAll(
			@RequestHeader("X-Auth-Token") String token,
			@RequestParam(required = false, defaultValue = "0") int page,
			@RequestParam(required = false, defaultValue = "50") int size) {
		Page<DependencyResponse> result = dependencyService.findAll(authSession.getUser(token), PageRequest.of(page, Math.min(size, 1000)));
		return ResponseEntity.ok(result.getContent());
	}

	@GetMapping("/{id}")
	public ResponseEntity<DependencyResponse> findById(@PathVariable Long id,
			@RequestHeader("X-Auth-Token") String token) {
		return ResponseEntity.ok(dependencyService.findById(id, authSession.getUser(token)));
	}

	@GetMapping("/by-source/{appId}")
	public ResponseEntity<List<DependencyResponse>> findBySourceApp(@PathVariable Long appId,
			@RequestHeader("X-Auth-Token") String token) {
		return ResponseEntity.ok(dependencyService.findBySourceApplicationId(appId, authSession.getUser(token)));
	}

	@GetMapping("/by-target/{appId}")
	public ResponseEntity<List<DependencyResponse>> findByTargetApp(@PathVariable Long appId,
			@RequestHeader("X-Auth-Token") String token) {
		return ResponseEntity.ok(dependencyService.findByTargetApplicationId(appId, authSession.getUser(token)));
	}

	@PostMapping
	public ResponseEntity<DependencyResponse> create(@Valid @RequestBody DependencyRequest request,
			@RequestHeader("X-Auth-Token") String token) {
		return ResponseEntity.status(HttpStatus.CREATED).body(dependencyService.create(request, authSession.getUser(token)));
	}

	@PostMapping("/batch")
	public ResponseEntity<List<DependencyResponse>> createBatch(@Valid @RequestBody List<DependencyRequest> requests,
			@RequestHeader("X-Auth-Token") String token) {
		return ResponseEntity.status(HttpStatus.CREATED).body(dependencyService.createBatch(requests, authSession.getUser(token)));
	}

	@PutMapping("/{id}")
	public ResponseEntity<DependencyResponse> update(@PathVariable Long id,
			@Valid @RequestBody DependencyRequest request,
			@RequestHeader("X-Auth-Token") String token) {
		return ResponseEntity.ok(dependencyService.update(id, request, authSession.getUser(token)));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id,
			@RequestHeader("X-Auth-Token") String token) {
		dependencyService.delete(id, authSession.getUser(token));
		return ResponseEntity.noContent().build();
	}

	@DeleteMapping("/by-source/{appId}")
	public ResponseEntity<Void> deleteBySourceApp(@PathVariable Long appId,
			@RequestHeader("X-Auth-Token") String token) {
		dependencyService.deleteBySourceApplicationId(appId, authSession.getUser(token));
		return ResponseEntity.noContent().build();
	}
}
