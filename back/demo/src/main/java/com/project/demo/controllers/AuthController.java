package com.project.demo.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.AuthSession;
import com.project.demo.data.entity.User;
import com.project.demo.dto.AdminChangePasswordRequest;
import com.project.demo.dto.AdminResetExecuteRequest;
import com.project.demo.dto.AuthLoginResponse;
import com.project.demo.dto.AuthResponse;
import com.project.demo.dto.LoginRequest;
import com.project.demo.dto.RegisterRequest;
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
	private final AuthSession authSession;

	public AuthController(AuthService authService, AuthSession authSession) {
		this.authService = authService;
		this.authSession = authSession;
	}

	@PostMapping("/admin/change-password")
	public ResponseEntity<SimpleResponse> changeAdminPassword(
			@RequestHeader("X-Auth-Token") String token,
			@Valid @RequestBody AdminChangePasswordRequest request,
			HttpServletRequest httpRequest) {
		User currentUser = authSession.getUser(token);
		if (!"GLOBAL_ADMIN".equals(currentUser.getRole())) {
			return ResponseEntity.status(HttpStatus.FORBIDDEN)
				.body(SimpleResponse.error("Accès refusé"));
		}
		try {
			authService.changeAdminPassword(currentUser.getEmail(), request.currentPassword(), request.newPassword(), httpRequest.getRemoteAddr());
			return ResponseEntity.ok(SimpleResponse.ok("Mot de passe modifié avec succès"));
		} catch (IllegalArgumentException e) {
			return ResponseEntity.badRequest().body(SimpleResponse.error(e.getMessage()));
		}
	}

	@PostMapping("/admin/reset-request")
	public ResponseEntity<SimpleResponse> requestAdminReset(
			@RequestHeader("X-Auth-Token") String token,
			HttpServletRequest httpRequest) {
		User currentUser = authSession.getUser(token);
		if (!"GLOBAL_ADMIN".equals(currentUser.getRole())) {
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
			@RequestHeader("X-Auth-Token") String token,
			@Valid @RequestBody AdminResetExecuteRequest request,
			HttpServletRequest httpRequest) {
		User currentUser = authSession.getUser(token);
		if (!"GLOBAL_ADMIN".equals(currentUser.getRole())) {
			return ResponseEntity.status(HttpStatus.FORBIDDEN)
				.body(SimpleResponse.error("Accès refusé"));
		}
		try {
			authService.executeAdminPasswordReset(request.token(), request.newPassword(), httpRequest.getRemoteAddr());
			return ResponseEntity.ok(SimpleResponse.ok("Mot de passe réinitialisé avec succès"));
		} catch (IllegalArgumentException e) {
			return ResponseEntity.badRequest().body(SimpleResponse.error(e.getMessage()));
		}
	}

	@PostMapping("/register")
	public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
		return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
	}

	@PostMapping("/login")
	public ResponseEntity<AuthLoginResponse> login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest) {
		try {
			return ResponseEntity.ok(authService.login(request, httpRequest.getRemoteAddr()));
		} catch (IllegalArgumentException e) {
			return ResponseEntity.ok(AuthLoginResponse.error(e.getMessage()));
		} catch (Exception e) {
			return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
				.body(AuthLoginResponse.error("Erreur interne du serveur"));
		}
	}

	@PostMapping("/logout")
	public ResponseEntity<SimpleResponse> logout(@RequestHeader("X-Auth-Token") String token) {
		authService.logout(token);
		return ResponseEntity.ok(SimpleResponse.ok("Déconnecté avec succès"));
	}

	@GetMapping("/me")
	public ResponseEntity<UserResponse> me(@RequestHeader("X-Auth-Token") String token) {
		return ResponseEntity.ok(authService.findById(authSession.getUser(token).getId()));
	}

	@GetMapping("/user/{id}")
	public ResponseEntity<UserResponse> getUser(@PathVariable Long id, @RequestHeader("X-Auth-Token") String token) {
		User currentUser = authSession.getUser(token);
		if (!"GLOBAL_ADMIN".equals(currentUser.getRole()) && !currentUser.getId().equals(id)) {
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
