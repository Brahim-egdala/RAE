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
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.project.demo.auth.AuthSession;
import com.project.demo.dto.ApplicationActionResponse;
import com.project.demo.dto.ApplicationDto;
import com.project.demo.dto.ApplicationListResponse;
import com.project.demo.dto.ApplicationRequest;
import com.project.demo.dto.ApplicationSingleResponse;
import com.project.demo.services.ApplicationServices;

import java.util.Map;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/applications")
public class ApplicationController {

    private final ApplicationServices applicationServices;
    private final AuthSession authSession;

    public ApplicationController(ApplicationServices applicationServices, AuthSession authSession) {
        this.applicationServices = applicationServices;
        this.authSession = authSession;
    }

    @GetMapping
    public ApplicationListResponse getAll(
            @RequestHeader("X-Auth-Token") String token,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "50") int size,
            @RequestParam(required = false) String sort) {
        PageRequest pageReq = createPageRequest(page, Math.min(size, 1000), sort);
        Page<ApplicationDto> result = applicationServices.getAll(authSession.getUser(token), pageReq);
        return new ApplicationListResponse(true, result.getContent(), page, size, result.getTotalElements(), result.getTotalPages());
    }

    @GetMapping("/all")
    public ApplicationListResponse getAllApplications(
            @RequestHeader("X-Auth-Token") String token) {
        return new ApplicationListResponse(true, applicationServices.getAllApplications());
    }

    @GetMapping("/{id}")
    public ApplicationSingleResponse getById(@PathVariable Long id, @RequestHeader("X-Auth-Token") String token) {
        return new ApplicationSingleResponse(true, applicationServices.getById(id, authSession.getUser(token)));
    }

    @GetMapping("/org/{orgId}")
    public ApplicationListResponse getByOrganization(
            @PathVariable Long orgId,
            @RequestHeader("X-Auth-Token") String token,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "50") int size) {
        PageRequest pageReq = PageRequest.of(page, Math.min(size, 1000));
        Page<ApplicationDto> result = applicationServices.findByOrganizationId(orgId, authSession.getUser(token), pageReq);
        return new ApplicationListResponse(true, result.getContent(), page, size, result.getTotalElements(), result.getTotalPages());
    }

    @GetMapping("/search")
    public ApplicationListResponse search(
            @RequestParam String q,
            @RequestHeader("X-Auth-Token") String token,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "50") int size,
            @RequestParam(required = false) String sort) {
        PageRequest pageReq = createPageRequest(page, Math.min(size, 1000), sort);
        Page<ApplicationDto> result = applicationServices.search(q, authSession.getUser(token), pageReq);
        return new ApplicationListResponse(true, result.getContent(), page, size, result.getTotalElements(), result.getTotalPages());
    }

	@PostMapping
	public ResponseEntity<ApplicationActionResponse> create(@Valid @RequestBody ApplicationRequest request, @RequestHeader("X-Auth-Token") String token) {
		com.project.demo.data.entity.Application saved = applicationServices.create(request, authSession.getUser(token));
		return ResponseEntity.status(HttpStatus.CREATED).body(new ApplicationActionResponse(true, "Application créée avec succès", saved.getId()));
	}

    @PutMapping("/{id}")
    public ApplicationActionResponse update(@PathVariable Long id, @Valid @RequestBody ApplicationRequest request, @RequestHeader("X-Auth-Token") String token) {
        applicationServices.update(id, request, authSession.getUser(token));
        return new ApplicationActionResponse(true, "Application mise à jour avec succès");
    }

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id, @RequestHeader("X-Auth-Token") String token) {
		applicationServices.delete(id, authSession.getUser(token));
		return ResponseEntity.noContent().build();
	}

	@PostMapping("/{id}/logo")
	public ResponseEntity<Map<String, Object>> uploadLogo(
			@PathVariable Long id,
			@RequestPart("file") MultipartFile file,
			@RequestHeader("X-Auth-Token") String token) {
		String logoUrl = applicationServices.updateLogo(id, authSession.getUser(token), file);
		return ResponseEntity.ok(Map.of("success", true, "logoUrl", logoUrl));
	}

	@DeleteMapping("/{id}/logo")
	public ResponseEntity<Map<String, Object>> removeLogo(
			@PathVariable Long id,
			@RequestHeader("X-Auth-Token") String token) {
		applicationServices.removeLogo(id, authSession.getUser(token));
		return ResponseEntity.ok(Map.of("success", true, "message", "Logo supprimé avec succès"));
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
