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
import com.project.demo.data.entity.Technology;
import com.project.demo.services.TechnologyServices;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/technologies")
public class TechnologyController {

	private final TechnologyServices technologyServices;
	private final AuthSession authSession;

	public TechnologyController(TechnologyServices technologyServices, AuthSession authSession) {
		this.technologyServices = technologyServices;
		this.authSession = authSession;
	}

	@GetMapping
	public List<Technology> getAll(@RequestHeader("X-Auth-Token") String token) {
		authSession.getUser(token);
		return technologyServices.getAll();
	}

	@GetMapping("/{id}")
	public Technology getById(@PathVariable Long id, @RequestHeader("X-Auth-Token") String token) {
		authSession.getUser(token);
		return technologyServices.getById(id);
	}

	@PostMapping
	public ResponseEntity<Technology> create(@Valid @RequestBody Technology technology,
			@RequestHeader("X-Auth-Token") String token) {
		authSession.getUser(token);
		Technology createdTechnology = technologyServices.create(technology);
		return ResponseEntity.status(HttpStatus.CREATED).body(createdTechnology);
	}

	@PutMapping("/{id}")
	public Technology update(@PathVariable Long id, @Valid @RequestBody Technology technology,
			@RequestHeader("X-Auth-Token") String token) {
		authSession.getUser(token);
		return technologyServices.update(id, technology);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id, @RequestHeader("X-Auth-Token") String token) {
		authSession.getUser(token);
		technologyServices.delete(id);
		return ResponseEntity.noContent().build();
	}
}
