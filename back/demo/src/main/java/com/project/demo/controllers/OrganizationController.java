package com.project.demo.controllers;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.UserContext;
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

	public OrganizationController(OrganizationService organizationService) {
		this.organizationService = organizationService;
	}

	@GetMapping
	public ResponseEntity<OrganizationListResponse> findAll(
			@RequestParam(required = false) Integer page,
			@RequestParam(required = false) Integer size,
			@RequestParam(required = false) String sort) {
		User currentUser = UserContext.currentUser();
		if (UserContext.hasRole("GLOBAL_ADMIN")) {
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
			@RequestParam(required = false) Integer page,
			@RequestParam(required = false) Integer size,
			@RequestParam(required = false) String sort) {
		User currentUser = UserContext.currentUser();
		if (!UserContext.hasRole("GLOBAL_ADMIN")) {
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

	@PreAuthorize("hasRole('GLOBAL_ADMIN')")
	@PostMapping
	public ResponseEntity<OrganizationResponse> create(@Valid @RequestBody OrganizationRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(organizationService.create(request, UserContext.currentUser()));
	}

	@PreAuthorize("hasRole('GLOBAL_ADMIN')")
	@PutMapping("/{id}")
	public ResponseEntity<OrganizationResponse> update(@PathVariable Long id, @Valid @RequestBody OrganizationRequest request) {
		return ResponseEntity.ok(organizationService.update(id, request, UserContext.currentUser()));
	}

	@PreAuthorize("hasRole('GLOBAL_ADMIN')")
	@PutMapping("/{id}/activate")
	public ResponseEntity<SimpleResponse> activate(@PathVariable Long id) {
		organizationService.activate(id, UserContext.currentUser());
		return ResponseEntity.ok(SimpleResponse.ok("Organisation activée avec succès"));
	}

	@PreAuthorize("hasRole('GLOBAL_ADMIN')")
	@PutMapping("/{id}/deactivate")
	public ResponseEntity<SimpleResponse> deactivate(@PathVariable Long id) {
		organizationService.deactivate(id, UserContext.currentUser());
		return ResponseEntity.ok(SimpleResponse.ok("Organisation désactivée avec succès"));
	}

	@PreAuthorize("hasRole('GLOBAL_ADMIN')")
	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id) {
		organizationService.delete(id, UserContext.currentUser());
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
