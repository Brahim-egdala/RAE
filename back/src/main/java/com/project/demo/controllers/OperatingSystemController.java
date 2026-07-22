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
import com.project.demo.data.entity.OperatingSystem;
import com.project.demo.services.OperatingSystemServices;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/operating-systems")
public class OperatingSystemController {

	private final OperatingSystemServices operatingSystemServices;

	public OperatingSystemController(OperatingSystemServices operatingSystemServices) {
		this.operatingSystemServices = operatingSystemServices;
	}

	@GetMapping
	public List<OperatingSystem> getAll() {
		UserContext.currentUser();
		return operatingSystemServices.getAll();
	}

	@GetMapping("/{id}")
	public OperatingSystem getById(@PathVariable Long id) {
		UserContext.currentUser();
		return operatingSystemServices.getById(id);
	}

	@PreAuthorize("hasRole('GLOBAL_ADMIN')")
	@PostMapping
	public ResponseEntity<OperatingSystem> create(@Valid @RequestBody OperatingSystem operatingSystem) {
		OperatingSystem createdOperatingSystem = operatingSystemServices.create(operatingSystem);
		return ResponseEntity.status(HttpStatus.CREATED).body(createdOperatingSystem);
	}

	@PreAuthorize("hasRole('GLOBAL_ADMIN')")
	@PutMapping("/{id}")
	public OperatingSystem update(@PathVariable Long id, @Valid @RequestBody OperatingSystem operatingSystem) {
		return operatingSystemServices.update(id, operatingSystem);
	}

	@PreAuthorize("hasRole('GLOBAL_ADMIN')")
	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id) {
		operatingSystemServices.delete(id);
		return ResponseEntity.noContent().build();
	}
}
