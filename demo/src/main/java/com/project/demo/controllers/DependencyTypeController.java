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

import com.project.demo.dto.DependencyTypeRequest;
import com.project.demo.dto.DependencyTypeResponse;
import com.project.demo.services.DependencyTypeService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/dependency-types")
@RequiredArgsConstructor
public class DependencyTypeController {

	private final DependencyTypeService dependencyTypeService;

	@GetMapping
	public ResponseEntity<List<DependencyTypeResponse>> findAll() {
		return ResponseEntity.ok(dependencyTypeService.findAll());
	}

	@GetMapping("/{id}")
	public ResponseEntity<DependencyTypeResponse> findById(@PathVariable Long id) {
		return ResponseEntity.ok(dependencyTypeService.findById(id));
	}

	@PostMapping
	public ResponseEntity<DependencyTypeResponse> create(@Valid @RequestBody DependencyTypeRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(dependencyTypeService.create(request));
	}

	@PutMapping("/{id}")
	public ResponseEntity<DependencyTypeResponse> update(@PathVariable Long id, @Valid @RequestBody DependencyTypeRequest request) {
		return ResponseEntity.ok(dependencyTypeService.update(id, request));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id) {
		dependencyTypeService.delete(id);
		return ResponseEntity.noContent().build();
	}
}
