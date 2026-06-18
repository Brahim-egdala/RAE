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

import com.project.demo.dto.DependencyRequest;
import com.project.demo.dto.DependencyResponse;
import com.project.demo.services.DependencyService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/dependencies")
@RequiredArgsConstructor
public class DependencyController {

	private final DependencyService dependencyService;

	@GetMapping
	public ResponseEntity<List<DependencyResponse>> findAll() {
		return ResponseEntity.ok(dependencyService.findAll());
	}

	@GetMapping("/{id}")
	public ResponseEntity<DependencyResponse> findById(@PathVariable Long id) {
		return ResponseEntity.ok(dependencyService.findById(id));
	}

	@PostMapping
	public ResponseEntity<DependencyResponse> create(@Valid @RequestBody DependencyRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(dependencyService.create(request));
	}

	@PutMapping("/{id}")
	public ResponseEntity<DependencyResponse> update(@PathVariable Long id, @Valid @RequestBody DependencyRequest request) {
		return ResponseEntity.ok(dependencyService.update(id, request));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id) {
		dependencyService.delete(id);
		return ResponseEntity.noContent().build();
	}
}
