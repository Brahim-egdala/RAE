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
import com.project.demo.data.entity.OperatingSystem;
import com.project.demo.services.OperatingSystemServices;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/operating-systems")
public class OperatingSystemController {

	private final OperatingSystemServices operatingSystemServices;
	private final AuthSession authSession;

	public OperatingSystemController(OperatingSystemServices operatingSystemServices, AuthSession authSession) {
		this.operatingSystemServices = operatingSystemServices;
		this.authSession = authSession;
	}

	@GetMapping
	public List<OperatingSystem> getAll(@RequestHeader("X-Auth-Token") String token) {
		authSession.getUser(token);
		return operatingSystemServices.getAll();
	}

	@GetMapping("/{id}")
	public OperatingSystem getById(@PathVariable Long id, @RequestHeader("X-Auth-Token") String token) {
		authSession.getUser(token);
		return operatingSystemServices.getById(id);
	}

	@PostMapping
	public ResponseEntity<OperatingSystem> create(@Valid @RequestBody OperatingSystem operatingSystem,
			@RequestHeader("X-Auth-Token") String token) {
		authSession.getUser(token);
		OperatingSystem createdOperatingSystem = operatingSystemServices.create(operatingSystem);
		return ResponseEntity.status(HttpStatus.CREATED).body(createdOperatingSystem);
	}

	@PutMapping("/{id}")
	public OperatingSystem update(@PathVariable Long id, @Valid @RequestBody OperatingSystem operatingSystem,
			@RequestHeader("X-Auth-Token") String token) {
		authSession.getUser(token);
		return operatingSystemServices.update(id, operatingSystem);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id, @RequestHeader("X-Auth-Token") String token) {
		authSession.getUser(token);
		operatingSystemServices.delete(id);
		return ResponseEntity.noContent().build();
	}
}
