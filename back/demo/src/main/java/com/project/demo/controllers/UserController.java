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
import com.project.demo.dto.SimpleResponse;
import com.project.demo.dto.UserRequest;
import com.project.demo.dto.UserResponse;
import com.project.demo.dto.UsersListResponse;
import com.project.demo.services.UserService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/users")
public class UserController {

	private final UserService userService;
	private final AuthSession authSession;

	public UserController(UserService userService, AuthSession authSession) {
		this.userService = userService;
		this.authSession = authSession;
	}

	@GetMapping
	public ResponseEntity<UsersListResponse> findAll(
			@RequestHeader("X-Auth-Token") String token,
			@RequestParam(required = false) Integer page,
			@RequestParam(required = false) Integer size,
			@RequestParam(required = false) String sort) {
		if (page != null && size != null) {
			Page<UserResponse> result = userService.findAll(authSession.getUser(token), createPageRequest(page, size, sort));
			return ResponseEntity.ok(new UsersListResponse(true, result.getContent(), page, size, result.getTotalElements(), result.getTotalPages()));
		}
		Page<UserResponse> result = userService.findAll(authSession.getUser(token), PageRequest.of(0, 1000));
		return ResponseEntity.ok(new UsersListResponse(true, result.getContent()));
	}

	@GetMapping("/search")
	public ResponseEntity<UsersListResponse> search(
			@RequestParam String q,
			@RequestHeader("X-Auth-Token") String token,
			@RequestParam(required = false) Integer page,
			@RequestParam(required = false) Integer size,
			@RequestParam(required = false) String sort) {
		if (page != null && size != null) {
			Page<UserResponse> result = userService.search(q, authSession.getUser(token), createPageRequest(page, size, sort));
			return ResponseEntity.ok(new UsersListResponse(true, result.getContent(), page, size, result.getTotalElements(), result.getTotalPages()));
		}
		Page<UserResponse> result = userService.search(q, authSession.getUser(token), PageRequest.of(0, 1000));
		return ResponseEntity.ok(new UsersListResponse(true, result.getContent()));
	}

	@GetMapping("/{id}")
	public ResponseEntity<UserResponse> findById(@PathVariable Long id, @RequestHeader("X-Auth-Token") String token) {
		return ResponseEntity.ok(userService.findById(id, authSession.getUser(token)));
	}

	@PostMapping
	public ResponseEntity<UserResponse> create(@Valid @RequestBody UserRequest request, @RequestHeader("X-Auth-Token") String token) {
		return ResponseEntity.status(HttpStatus.CREATED).body(userService.create(request, authSession.getUser(token)));
	}

	@PutMapping("/{id}")
	public ResponseEntity<UserResponse> update(@PathVariable Long id, @Valid @RequestBody UserRequest request, @RequestHeader("X-Auth-Token") String token) {
		return ResponseEntity.ok(userService.update(id, request, authSession.getUser(token)));
	}

	@PutMapping("/{id}/activate")
	public ResponseEntity<SimpleResponse> activate(@PathVariable Long id, @RequestHeader("X-Auth-Token") String token) {
		userService.activate(id, authSession.getUser(token));
		return ResponseEntity.ok(SimpleResponse.ok("Utilisateur activé avec succès"));
	}

	@PutMapping("/{id}/deactivate")
	public ResponseEntity<SimpleResponse> deactivate(@PathVariable Long id, @RequestHeader("X-Auth-Token") String token) {
		userService.deactivate(id, authSession.getUser(token));
		return ResponseEntity.ok(SimpleResponse.ok("Utilisateur désactivé avec succès"));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id, @RequestHeader("X-Auth-Token") String token) {
		userService.delete(id, authSession.getUser(token));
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
