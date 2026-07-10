package com.project.demo.services;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.demo.auth.AuthSession;
import com.project.demo.data.entity.User;
import com.project.demo.data.repositories.OrganizationRepository;
import com.project.demo.data.repositories.UserRepository;
import com.project.demo.dto.AuthLoginResponse;
import com.project.demo.dto.AuthResponse;
import com.project.demo.dto.LoginRequest;
import com.project.demo.dto.RegisterRequest;
import com.project.demo.dto.UserResponse;

import jakarta.persistence.EntityNotFoundException;

@Service
public class AuthService {

	private final UserRepository userRepository;
	private final OrganizationRepository organizationRepository;
	private final PasswordEncoder passwordEncoder;
	private final AuthSession authSession;
	private final NotificationService notificationService;
	private final AuditService auditService;
	private final RateLimiterService rateLimiterService;

	private final Map<String, ResetTokenEntry> resetTokens = new ConcurrentHashMap<>();
	private static final long TOKEN_EXPIRY_MINUTES = 15;

	private record ResetTokenEntry(String email, Instant createdAt) {}

	public AuthService(UserRepository userRepository, OrganizationRepository organizationRepository, PasswordEncoder passwordEncoder, AuthSession authSession, NotificationService notificationService, AuditService auditService, RateLimiterService rateLimiterService) {
		this.userRepository = userRepository;
		this.organizationRepository = organizationRepository;
		this.passwordEncoder = passwordEncoder;
		this.authSession = authSession;
		this.notificationService = notificationService;
		this.auditService = auditService;
		this.rateLimiterService = rateLimiterService;
	}

	@Transactional
	public void changeAdminPassword(String email, String currentPassword, String newPassword, String ipAddress) {
		String rateLimitKey = "change-password:" + email;
		if (!rateLimiterService.isAllowed(rateLimitKey)) {
			auditService.log("ADMIN_PASSWORD_CHANGE_BLOCKED", email,
				"Tentative bloquée par le limiteur de débit (5+ tentatives en 15 min)", ipAddress);
			throw new IllegalArgumentException("Trop de tentatives. Veuillez réessayer dans 15 minutes.");
		}

		User user = userRepository.findByEmailIgnoreCase(email)
			.orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable"));

		if (!"GLOBAL_ADMIN".equals(user.getRole())) {
			throw new IllegalArgumentException("Accès refusé");
		}

		if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
			auditService.log("ADMIN_PASSWORD_CHANGE_FAILED", email,
				"Échec : mot de passe actuel incorrect", ipAddress);
			throw new IllegalArgumentException("Mot de passe actuel incorrect");
		}

		user.setPassword(passwordEncoder.encode(newPassword));
		userRepository.save(user);

		authSession.removeSessionsForUser(user.getId());
		rateLimiterService.clear(rateLimitKey);
		auditService.log("ADMIN_PASSWORD_CHANGED", email,
			"Mot de passe modifié avec succès", ipAddress);
		notificationService.createNotification(0L,
			"Le mot de passe du compte administrateur (" + email + ") a été modifié.");
	}

	@Transactional
	public String requestAdminPasswordReset(String email, String ipAddress) {
		String rateLimitKey = "reset-request:" + email;
		if (!rateLimiterService.isAllowed(rateLimitKey)) {
			auditService.log("ADMIN_RESET_REQUEST_BLOCKED", email,
				"Demande de réinitialisation bloquée par le limiteur de débit", ipAddress);
			throw new IllegalArgumentException("Trop de tentatives. Veuillez réessayer dans 15 minutes.");
		}

		String token = UUID.randomUUID().toString();
		resetTokens.put(token, new ResetTokenEntry(email, Instant.now()));

		rateLimiterService.clear(rateLimitKey);
		auditService.log("ADMIN_RESET_TOKEN_GENERATED", email,
			"Jeton de réinitialisation généré (expire dans " + TOKEN_EXPIRY_MINUTES + " min)", ipAddress);
		notificationService.createNotification(0L,
			"Demande de réinitialisation du mot de passe administrateur pour : " + email);

		return token;
	}

	@Transactional
	public void executeAdminPasswordReset(String token, String newPassword, String ipAddress) {
		String rateLimitKey = "reset-execute:" + token;
		if (!rateLimiterService.isAllowed(rateLimitKey)) {
			throw new IllegalArgumentException("Trop de tentatives. Veuillez réessayer dans 15 minutes.");
		}

		ResetTokenEntry entry = resetTokens.get(token);
		if (entry == null) {
			auditService.log("ADMIN_RESET_EXECUTE_FAILED", "inconnu",
				"Échec : jeton invalide ou inexistant", ipAddress);
			throw new IllegalArgumentException("Jeton invalide ou expiré");
		}

		if (Instant.now().isAfter(entry.createdAt().plusSeconds(TOKEN_EXPIRY_MINUTES * 60))) {
			resetTokens.remove(token);
			auditService.log("ADMIN_RESET_EXECUTE_FAILED", entry.email(),
				"Échec : jeton expiré", ipAddress);
			throw new IllegalArgumentException("Jeton expiré. Veuillez refaire une demande.");
		}

		User user = userRepository.findByEmailIgnoreCase(entry.email())
			.orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable"));

		if (!"GLOBAL_ADMIN".equals(user.getRole())) {
			resetTokens.remove(token);
			throw new IllegalArgumentException("Accès refusé");
		}

		user.setPassword(passwordEncoder.encode(newPassword));
		userRepository.save(user);

		authSession.removeSessionsForUser(user.getId());
		resetTokens.remove(token);
		rateLimiterService.clear(rateLimitKey);
		auditService.log("ADMIN_PASSWORD_RESET_EXECUTED", entry.email(),
			"Réinitialisation du mot de passe effectuée", ipAddress);
		notificationService.createNotification(0L,
			"Le mot de passe du compte administrateur (" + entry.email() + ") a été réinitialisé.");
	}

	@Transactional
	public AuthResponse register(RegisterRequest request) {
		if (userRepository.existsByEmail(request.email())) {
			throw new IllegalArgumentException("Email existe déjà");
		}

		User user = User.builder()
			.fullName(request.fullName())
			.email(request.email())
			.password(passwordEncoder.encode(request.password()))
			.role("USER")
			.permission("READ_ONLY")
			.active(true)
			.organization(request.organizationId() != null
				? organizationRepository.findById(request.organizationId())
					.orElseThrow(() -> new EntityNotFoundException("Organisation introuvable avec cet identifiant: " + request.organizationId()))
				: null)
			.build();

		user = userRepository.save(user);

		return toAuthResponse(user);
	}

	@Transactional
	public AuthLoginResponse login(LoginRequest request, String ipAddress) {
		String rateLimitKey = "login:" + request.username();
		if (!rateLimiterService.isAllowed(rateLimitKey)) {
			auditService.log("LOGIN_BLOCKED", request.username(),
				"Tentative de connexion bloquée par le limiteur de débit", ipAddress);
			throw new IllegalArgumentException("Trop de tentatives. Veuillez réessayer dans 15 minutes.");
		}

		User user;
		try {
			user = userRepository.findByEmailIgnoreCase(request.username())
				.orElseThrow(() -> new IllegalArgumentException("Email ou mot de passe invalide"));
		} catch (IllegalArgumentException e) {
			auditService.log("LOGIN_FAILED", request.username(), "Email introuvable", ipAddress);
			throw e;
		}

		if (!user.isActive()) {
			auditService.log("LOGIN_FAILED", request.username(), "Compte bloqué", ipAddress);
			throw new IllegalArgumentException("Your account has been blocked.");
		}

		if (user.getOrganization() != null && !user.getOrganization().isActive()) {
			auditService.log("LOGIN_FAILED", request.username(), "Organisation désactivée", ipAddress);
			throw new IllegalArgumentException("Organisation désactivée. Veuillez contacter l'administrateur.");
		}

		if (passwordEncoder.matches(request.password(), user.getPassword())) {
			rateLimiterService.clear(rateLimitKey);
			auditService.log("LOGIN_SUCCESS", request.username(), "Connexion réussie", ipAddress);
			String token = authSession.createSession(user);
			return AuthLoginResponse.ok(toUserResponse(user), token);
		}

		auditService.log("LOGIN_FAILED", request.username(), "Mot de passe incorrect", ipAddress);
		throw new IllegalArgumentException("Email ou mot de passe invalide");
	}

	@Transactional
	public void invalidateUserSessions(Long userId) {
		authSession.removeSessionsForUser(userId);
	}

	@Transactional(readOnly = true)
	public UserResponse findById(Long id) {
		return userRepository.findById(id)
			.map(this::toUserResponse)
			.orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable avec l'identifiant : " + id));
	}

	@Transactional(readOnly = true)
	public void resetPassword(String email) {
		notificationService.createNotification(0L, "Demande de réinitialisation de mot de passe pour : " + email, email);
	}

	public void logout(String token) {
		authSession.removeSession(token);
	}

	private AuthResponse toAuthResponse(User user) {
		return new AuthResponse(
			user.getId(),
			user.getFullName(),
			user.getEmail(),
			user.getRole(),
			user.getPermission(),
			user.getOrganization() != null ? user.getOrganization().getId() : null
		);
	}

	private UserResponse toUserResponse(User user) {
		return new UserResponse(
			user.getId(),
			user.getFullName(),
			user.getEmail(),
			user.getRole(),
			user.getPermission(),
			user.getOrganization() != null ? user.getOrganization().getId() : null,
			user.getOrganization() != null ? user.getOrganization().getName() : null,
			user.isActive()
		);
	}
}
