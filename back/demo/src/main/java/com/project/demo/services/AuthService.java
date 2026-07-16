package com.project.demo.services;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.demo.auth.UserContext;
import com.project.demo.data.entity.User;
import com.project.demo.data.repositories.OrganizationRepository;
import com.project.demo.data.repositories.UserRepository;
import com.project.demo.dto.UserResponse;

import jakarta.persistence.EntityNotFoundException;

@Service
public class AuthService {

	private final UserRepository userRepository;
	private final OrganizationRepository organizationRepository;
	private final PasswordEncoder passwordEncoder;
	private final NotificationService notificationService;
	private final AuditService auditService;
	private final RateLimiterService rateLimiterService;

	private final Map<String, ResetTokenEntry> resetTokens = new ConcurrentHashMap<>();
	private static final long TOKEN_EXPIRY_MINUTES = 15;

	private record ResetTokenEntry(String email, Instant createdAt) {}

	public AuthService(UserRepository userRepository, OrganizationRepository organizationRepository, PasswordEncoder passwordEncoder, NotificationService notificationService, AuditService auditService, RateLimiterService rateLimiterService) {
		this.userRepository = userRepository;
		this.organizationRepository = organizationRepository;
		this.passwordEncoder = passwordEncoder;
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

		if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
			auditService.log("ADMIN_PASSWORD_CHANGE_FAILED", email,
				"Échec : mot de passe actuel incorrect", ipAddress);
			throw new IllegalArgumentException("Mot de passe actuel incorrect");
		}

		user.setPassword(passwordEncoder.encode(newPassword));
		userRepository.save(user);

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

		user.setPassword(passwordEncoder.encode(newPassword));
		userRepository.save(user);

		resetTokens.remove(token);
		rateLimiterService.clear(rateLimitKey);
		auditService.log("ADMIN_PASSWORD_RESET_EXECUTED", entry.email(),
			"Réinitialisation du mot de passe effectuée", ipAddress);
		notificationService.createNotification(0L,
			"Le mot de passe du compte administrateur (" + entry.email() + ") a été réinitialisé.");
	}

	@Transactional(readOnly = true)
	public UserResponse findById(Long id) {
		return userRepository.findById(id)
			.map(this::toUserResponse)
			.orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable avec l'identifiant : " + id));
	}

	@Transactional
	public void resetPassword(String email) {
		notificationService.createNotification(0L, "Demande de réinitialisation de mot de passe pour : " + email, email);
	}

	private UserResponse toUserResponse(User user) {
		return new UserResponse(
			user.getId(),
			user.getFullName(),
			user.getEmail(),
			null,
			user.getPermission(),
			user.getOrganization() != null ? user.getOrganization().getId() : null,
			user.getOrganization() != null ? user.getOrganization().getName() : null,
			user.isActive()
		);
	}
}
