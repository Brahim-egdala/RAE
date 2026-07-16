package com.project.demo.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.UserContext;
import com.project.demo.data.entity.User;
import com.project.demo.dto.AdminChangePasswordRequest;
import com.project.demo.dto.AdminResetExecuteRequest;
import com.project.demo.dto.ResetPasswordRequest;
import com.project.demo.dto.SimpleResponse;
import com.project.demo.dto.UserResponse;
import com.project.demo.services.AuthService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	private final AuthService authService;

	public AuthController(AuthService authService) {
		this.authService = authService;
	}

	@PostMapping("/admin/change-password")
	public ResponseEntity<SimpleResponse> changeAdminPassword(
			@RequestBody AdminChangePasswordRequest request,
			HttpServletRequest httpRequest) {
		User currentUser = UserContext.currentUser();
		if (!UserContext.hasRole("GLOBAL_ADMIN")) {
			return ResponseEntity.status(HttpStatus.FORBIDDEN)
				.body(SimpleResponse.error("Accès refusé"));
		}
		if (request.currentPassword() == null || request.currentPassword().isBlank()) {
			return ResponseEntity.badRequest().body(SimpleResponse.error("Mot de passe actuel requis"));
		}
		if (request.newPassword() == null || request.newPassword().isBlank()) {
			return ResponseEntity.badRequest().body(SimpleResponse.error("Nouveau mot de passe requis"));
		}
		try {
			authService.changeAdminPassword(currentUser.getEmail(), request.currentPassword(), request.newPassword(), httpRequest.getRemoteAddr());
			return ResponseEntity.ok(SimpleResponse.ok("Mot de passe modifié avec succès"));
		} catch (IllegalArgumentException e) {
			return ResponseEntity.badRequest().body(SimpleResponse.error(e.getMessage()));
		}
	}

	@PostMapping("/admin/reset-request")
	public ResponseEntity<SimpleResponse> requestAdminReset(HttpServletRequest httpRequest) {
		User currentUser = UserContext.currentUser();
		if (!UserContext.hasRole("GLOBAL_ADMIN")) {
			return ResponseEntity.status(HttpStatus.FORBIDDEN)
				.body(SimpleResponse.error("Accès refusé"));
		}
		try {
			authService.requestAdminPasswordReset(currentUser.getEmail(), httpRequest.getRemoteAddr());
			return ResponseEntity.ok(SimpleResponse.ok("Demande de réinitialisation enregistrée"));
		} catch (IllegalArgumentException e) {
			return ResponseEntity.badRequest().body(SimpleResponse.error(e.getMessage()));
		}
	}

	@PostMapping("/admin/reset-execute")
	public ResponseEntity<SimpleResponse> executeAdminReset(
			@RequestBody AdminResetExecuteRequest request,
			HttpServletRequest httpRequest) {
		User currentUser = UserContext.currentUser();
		if (!UserContext.hasRole("GLOBAL_ADMIN")) {
			return ResponseEntity.status(HttpStatus.FORBIDDEN)
				.body(SimpleResponse.error("Accès refusé"));
		}
		if (request.token() == null || request.token().isBlank()) {
			return ResponseEntity.badRequest().body(SimpleResponse.error("Token requis"));
		}
		if (request.newPassword() == null || request.newPassword().isBlank()) {
			return ResponseEntity.badRequest().body(SimpleResponse.error("Nouveau mot de passe requis"));
		}
		try {
			authService.executeAdminPasswordReset(request.token(), request.newPassword(), httpRequest.getRemoteAddr());
			return ResponseEntity.ok(SimpleResponse.ok("Mot de passe réinitialisé avec succès"));
		} catch (IllegalArgumentException e) {
			return ResponseEntity.badRequest().body(SimpleResponse.error(e.getMessage()));
		}
	}

	@GetMapping("/me")
	public ResponseEntity<UserResponse> me() {
		UserResponse response = authService.findById(UserContext.currentUser().getId());
		UserResponse enriched = new UserResponse(
			response.id(), response.fullName(), response.email(),
			UserContext.currentRole(),
			response.permission(), response.organizationId(), response.organizationName(),
			response.active()
		);
		return ResponseEntity.ok(enriched);
	}

	@GetMapping("/user/{id}")
	public ResponseEntity<UserResponse> getUser(@PathVariable Long id) {
		User currentUser = UserContext.currentUser();
		if (!UserContext.hasRole("GLOBAL_ADMIN") && !currentUser.getId().equals(id)) {
			return ResponseEntity.status(HttpStatus.FORBIDDEN)
				.body(null);
		}
		return ResponseEntity.ok(authService.findById(id));
	}

	@PostMapping("/reset-password-request")
	public ResponseEntity<SimpleResponse> resetPasswordRequest(@Valid @RequestBody ResetPasswordRequest request) {
		authService.resetPassword(request.email());
		return ResponseEntity.ok(SimpleResponse.ok("Si cet email existe, un lien de réinitialisation a été envoyé."));
	}
}
