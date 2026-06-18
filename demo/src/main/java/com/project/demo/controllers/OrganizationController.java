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

import com.project.demo.dto.OrganizationRequest;
import com.project.demo.dto.OrganizationResponse;
import com.project.demo.services.OrganizationService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/organizations")
@RequiredArgsConstructor
public class OrganizationController {

	private final OrganizationService organizationService;

	@GetMapping
	public ResponseEntity<List<OrganizationResponse>> findAll() {
		return ResponseEntity.ok(organizationService.findAll());
	}

	@GetMapping("/{id}")
	public ResponseEntity<OrganizationResponse> findById(@PathVariable Long id) {
		return ResponseEntity.ok(organizationService.findById(id));
	}

	@PostMapping
	public ResponseEntity<OrganizationResponse> create(@Valid @RequestBody OrganizationRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(organizationService.create(request));
	}

	@PutMapping("/{id}")
	public ResponseEntity<OrganizationResponse> update(@PathVariable Long id, @Valid @RequestBody OrganizationRequest request) {
		return ResponseEntity.ok(organizationService.update(id, request));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id) {
		organizationService.delete(id);
		return ResponseEntity.noContent().build();
	}
}
