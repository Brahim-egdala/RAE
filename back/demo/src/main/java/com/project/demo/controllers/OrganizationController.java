package com.project.demo.controllers;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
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
import com.project.demo.auth.UnauthorizedException;
import com.project.demo.data.entity.User;
import com.project.demo.dto.OrganizationListResponse;
import com.project.demo.dto.OrganizationRequest;
import com.project.demo.dto.OrganizationResponse;
import com.project.demo.dto.SimpleResponse;
import com.project.demo.services.OrganizationService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/organizations")
public class OrganizationController {

	private final OrganizationService organizationService;
	private final AuthSession authSession;

	public OrganizationController(OrganizationService organizationService, AuthSession authSession) {
		this.organizationService = organizationService;
		this.authSession = authSession;
	}

	@GetMapping
	public ResponseEntity<OrganizationListResponse> findAll(
			@RequestHeader("X-Auth-Token") String token,
			@RequestParam(required = false) Integer page,
			@RequestParam(required = false) Integer size,
			@RequestParam(required = false) String sort) {
		User currentUser = authSession.getUser(token);
		if ("GLOBAL_ADMIN".equals(currentUser.getRole())) {
			if (page != null && size != null) {
				Page<OrganizationResponse> result = organizationService.findAll(createPageRequest(page, size, sort));
				return ResponseEntity.ok(new OrganizationListResponse(true, result.getContent(), page, size, result.getTotalElements(), result.getTotalPages()));
			}
			Page<OrganizationResponse> result = organizationService.findAll(PageRequest.of(0, 1000));
			return ResponseEntity.ok(new OrganizationListResponse(true, result.getContent()));
		}
		Long orgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
		if (orgId == null) {
			return ResponseEntity.ok(new OrganizationListResponse(true, java.util.List.of()));
		}
		OrganizationResponse userOrg = organizationService.findById(orgId);
		return ResponseEntity.ok(new OrganizationListResponse(true, java.util.List.of(userOrg)));
	}

	@GetMapping("/search")
	public ResponseEntity<OrganizationListResponse> search(
			@RequestParam String q,
			@RequestHeader("X-Auth-Token") String token,
			@RequestParam(required = false) Integer page,
			@RequestParam(required = false) Integer size,
			@RequestParam(required = false) String sort) {
		User currentUser = authSession.getUser(token);
		if (!"GLOBAL_ADMIN".equals(currentUser.getRole())) {
			Long orgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			if (orgId == null) {
				return ResponseEntity.ok(new OrganizationListResponse(true, java.util.List.of()));
			}
			OrganizationResponse userOrg = organizationService.findById(orgId);
			if (userOrg.name().toLowerCase().contains(q.toLowerCase())) {
				return ResponseEntity.ok(new OrganizationListResponse(true, java.util.List.of(userOrg)));
			}
			return ResponseEntity.ok(new OrganizationListResponse(true, java.util.List.of()));
		}
		if (page != null && size != null) {
			Page<OrganizationResponse> result = organizationService.search(q, createPageRequest(page, size, sort));
			return ResponseEntity.ok(new OrganizationListResponse(true, result.getContent(), page, size, result.getTotalElements(), result.getTotalPages()));
		}
		Page<OrganizationResponse> result = organizationService.search(q, PageRequest.of(0, 1000));
		return ResponseEntity.ok(new OrganizationListResponse(true, result.getContent()));
	}

	@GetMapping("/{id}")
	public ResponseEntity<OrganizationResponse> findById(@PathVariable Long id) {
		return ResponseEntity.ok(organizationService.findById(id));
	}

	@PostMapping
	public ResponseEntity<OrganizationResponse> create(@Valid @RequestBody OrganizationRequest request, @RequestHeader("X-Auth-Token") String token) {
		return ResponseEntity.status(HttpStatus.CREATED).body(organizationService.create(request, authSession.getUser(token)));
	}

	@PutMapping("/{id}")
	public ResponseEntity<OrganizationResponse> update(@PathVariable Long id, @Valid @RequestBody OrganizationRequest request, @RequestHeader("X-Auth-Token") String token) {
		return ResponseEntity.ok(organizationService.update(id, request, authSession.getUser(token)));
	}

	@PutMapping("/{id}/activate")
	public ResponseEntity<SimpleResponse> activate(@PathVariable Long id, @RequestHeader("X-Auth-Token") String token) {
		organizationService.activate(id, authSession.getUser(token));
		return ResponseEntity.ok(SimpleResponse.ok("Organisation activée avec succès"));
	}

	@PutMapping("/{id}/deactivate")
	public ResponseEntity<SimpleResponse> deactivate(@PathVariable Long id, @RequestHeader("X-Auth-Token") String token) {
		organizationService.deactivate(id, authSession.getUser(token));
		return ResponseEntity.ok(SimpleResponse.ok("Organisation désactivée avec succès"));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id, @RequestHeader("X-Auth-Token") String token) {
		organizationService.delete(id, authSession.getUser(token));
		return ResponseEntity.noContent().build();
	}

	private PageRequest createPageRequest(int page, int size, String sort) {
		if (sort != null && !sort.isBlank()) {
			String[] parts = sort.split(",");
			Sort.Direction direction = Sort.Direction.ASC;
			String property = parts[0];
			if (parts.length > 1 && parts[1].equalsIgnoreCase("desc")) {
				direction = Sort.Direction.DESC;
			}
			return PageRequest.of(page, size, Sort.by(direction, property));
		}
		return PageRequest.of(page, size);
	}
}
