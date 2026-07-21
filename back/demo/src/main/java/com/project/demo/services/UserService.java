package com.project.demo.services;

import java.util.List;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.project.demo.auth.UnauthorizedException;
import com.project.demo.auth.UserContext;
import com.project.demo.data.entity.Organization;
import com.project.demo.data.entity.User;
import com.project.demo.data.repositories.OrganizationRepository;
import com.project.demo.data.repositories.UserRepository;
import com.project.demo.dto.UserRequest;
import com.project.demo.dto.UserResponse;

import jakarta.persistence.EntityNotFoundException;

@Service
public class UserService {

	private final UserRepository userRepository;
	private final OrganizationRepository organizationRepository;
	private final KeycloakAdminService keycloakAdminService;

	private static final Logger log = LoggerFactory.getLogger(UserService.class);

	public UserService(UserRepository userRepository, OrganizationRepository organizationRepository, KeycloakAdminService keycloakAdminService) {
		this.userRepository = userRepository;
		this.organizationRepository = organizationRepository;
		this.keycloakAdminService = keycloakAdminService;
	}

	@Transactional(readOnly = true)
	public Page<UserResponse> findAll(User currentUser, Pageable pageable) {
		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			return userRepository.findAll(pageable).map(this::toResponse);
		}
		Long orgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
		if (orgId == null) {
			throw new UnauthorizedException("Vous n'êtes rattaché à aucune organisation");
		}
		return userRepository.findByOrganizationId(orgId, pageable).map(this::toResponse);
	}

	@Transactional(readOnly = true)
	public UserResponse findById(Long id, User currentUser) {
		User target = userRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable avec l'identifiant : " + id));

		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			return toResponse(target);
		}

		Long currentOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
		Long targetOrgId = target.getOrganization() != null ? target.getOrganization().getId() : null;
		if (currentOrgId != null && currentOrgId.equals(targetOrgId)) {
			return toResponse(target);
		}
		throw new UnauthorizedException("Vous ne pouvez voir que les utilisateurs de votre organisation");
	}

	@Transactional
	public UserResponse create(UserRequest request, User currentUser) {
		if (!UserContext.hasRole("GLOBAL_ADMIN") && !UserContext.hasRole("ORGANIZATION_ADMIN")) {
			throw new UnauthorizedException("Seul un GLOBAL_ADMIN ou ORGANIZATION_ADMIN peut créer des utilisateurs");
		}

		if (request.role() == null || request.role().isBlank()) {
			throw new IllegalArgumentException("Le rôle est obligatoire");
		}
		if (!List.of("GLOBAL_ADMIN", "ORGANIZATION_ADMIN", "USER").contains(request.role())) {
			throw new IllegalArgumentException("Rôle invalide: " + request.role());
		}

		if (userRepository.existsByEmail(request.email())) {
			throw new IllegalArgumentException("Email déjà utilisé");
		}

		if (UserContext.hasRole("ORGANIZATION_ADMIN")) {
			if (!"USER".equals(request.role())) {
				throw new UnauthorizedException("Vous ne pouvez créer que des utilisateurs avec le rôle USER");
			}
			Long currentOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			if (currentOrgId == null) {
				throw new UnauthorizedException("Vous n'êtes rattaché à aucune organisation");
			}
			if (request.organizationId() == null || !currentOrgId.equals(request.organizationId())) {
				throw new UnauthorizedException("Vous ne pouvez créer des utilisateurs que dans votre organisation");
			}
		}

		if ("ORGANIZATION_ADMIN".equals(request.role())) {
			if (request.organizationId() == null) {
				throw new IllegalArgumentException("L'organisation est obligatoire pour un Admin d'Organisation");
			}
			boolean alreadyExists = userRepository.existsByRoleAndOrganizationId("ORGANIZATION_ADMIN", request.organizationId());
			if (alreadyExists) {
				throw new IllegalArgumentException("Un Admin d'Organisation existe déjà pour cette organisation");
			}
		}

		Organization organization = null;
		if (request.organizationId() != null) {
			organization = organizationRepository.findById(request.organizationId())
				.orElseThrow(() -> new EntityNotFoundException("Organisation introuvable avec l'identifiant : " + request.organizationId()));
		}

		String keycloakId;
		try {
			keycloakId = keycloakAdminService.createUser(request.email(), request.password(), request.fullName());
			keycloakAdminService.assignRole(keycloakId, request.role());
		} catch (RuntimeException e) {
			throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
				"Erreur lors de la création du compte d'authentification: " + e.getMessage());
		}

		User user = User.builder()
			.fullName(request.fullName())
			.email(request.email())
			.password(UUID.randomUUID().toString())
			.keycloakId(keycloakId)
			.permission(request.permission())
			.role(request.role())
			.organization(organization)
			.active(true)
			.build();

		try {
			return toResponse(userRepository.save(user));
		} catch (Exception e) {
			try { keycloakAdminService.deleteUser(keycloakId); } catch (Exception ignored) {}
			throw e;
		}
	}

	@Transactional
	public UserResponse update(Long id, UserRequest request, User currentUser) {
		User target = userRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable avec l'identifiant : " + id));

		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			return performUpdate(target, request);
		}

		if (UserContext.hasRole("ORGANIZATION_ADMIN")) {
			Long currentOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			Long targetOrgId = target.getOrganization() != null ? target.getOrganization().getId() : null;
			if (currentOrgId == null || !currentOrgId.equals(targetOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez modifier que les utilisateurs de votre organisation");
			}
			return performUpdate(target, request);
		}

		throw new UnauthorizedException("Accès refusé");
	}

	@Transactional
	public UserResponse updatePermission(Long id, String permission, User currentUser) {
		User target = userRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable avec l'identifiant : " + id));

		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			target.setPermission(permission);
			return toResponse(userRepository.save(target));
		}

		if (UserContext.hasRole("ORGANIZATION_ADMIN")) {
			Long currentOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			Long targetOrgId = target.getOrganization() != null ? target.getOrganization().getId() : null;
			if (currentOrgId == null || !currentOrgId.equals(targetOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez modifier que les utilisateurs de votre organisation");
			}
			target.setPermission(permission);
			return toResponse(userRepository.save(target));
		}

		throw new UnauthorizedException("Accès refusé");
	}

	private String resolveKeycloakId(User target) {
		if (target.getKeycloakId() != null) {
			return target.getKeycloakId();
		}
		String kcId = keycloakAdminService.findUserIdByEmail(target.getEmail());
		if (kcId != null) {
			target.setKeycloakId(kcId);
			userRepository.save(target);
			return kcId;
		}
		return null;
	}

	@Transactional
	public void activate(Long id, User currentUser) {
		User target = userRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable avec l'identifiant : " + id));

		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			target.setActive(true);
			userRepository.save(target);
			String kcId = resolveKeycloakId(target);
			if (kcId != null) {
				keycloakAdminService.setUserEnabled(kcId, true);
			}
			return;
		}

		if (UserContext.hasRole("ORGANIZATION_ADMIN")) {
			Long currentOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			Long targetOrgId = target.getOrganization() != null ? target.getOrganization().getId() : null;
			if (currentOrgId == null || !currentOrgId.equals(targetOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez activer que les utilisateurs de votre organisation");
			}
			target.setActive(true);
			userRepository.save(target);
			String kcId = resolveKeycloakId(target);
			if (kcId != null) {
				keycloakAdminService.setUserEnabled(kcId, true);
			}
			return;
		}

		throw new UnauthorizedException("Accès refusé");
	}

	@Transactional
	public void deactivate(Long id, User currentUser) {
		User target = userRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable avec l'identifiant : " + id));

		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			if (id.equals(currentUser.getId())) {
				throw new IllegalArgumentException("Vous ne pouvez pas désactiver votre propre compte");
			}
			target.setActive(false);
			userRepository.save(target);
			String kcId = resolveKeycloakId(target);
			if (kcId != null) {
				keycloakAdminService.setUserEnabled(kcId, false);
			}
			return;
		}

		if (UserContext.hasRole("ORGANIZATION_ADMIN")) {
			Long currentOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			Long targetOrgId = target.getOrganization() != null ? target.getOrganization().getId() : null;
			if (currentOrgId == null || !currentOrgId.equals(targetOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez désactiver que les utilisateurs de votre organisation");
			}
			target.setActive(false);
			userRepository.save(target);
			String kcId = resolveKeycloakId(target);
			if (kcId != null) {
				keycloakAdminService.setUserEnabled(kcId, false);
			}
			return;
		}

		throw new UnauthorizedException("Accès refusé");
	}

	@Transactional
	public void delete(Long id, User currentUser) {
		User target = userRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable avec l'identifiant : " + id));

		String keycloakId = target.getKeycloakId();

		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			if (id.equals(currentUser.getId())) {
				throw new IllegalArgumentException("Vous ne pouvez pas supprimer votre propre compte");
			}
			userRepository.deleteById(id);
			if (keycloakId != null) {
				try { keycloakAdminService.deleteUser(keycloakId); } catch (Exception ignored) {}
			}
			return;
		}

		if (UserContext.hasRole("ORGANIZATION_ADMIN")) {
			Long currentOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			Long targetOrgId = target.getOrganization() != null ? target.getOrganization().getId() : null;
			if (currentOrgId == null || !currentOrgId.equals(targetOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez supprimer que les utilisateurs de votre organisation");
			}
			userRepository.deleteById(id);
			if (keycloakId != null) {
				try { keycloakAdminService.deleteUser(keycloakId); } catch (Exception ignored) {}
			}
			return;
		}

		throw new UnauthorizedException("Accès refusé");
	}

	@Transactional(readOnly = true)
	public Page<UserResponse> search(String q, User currentUser, Pageable pageable) {
		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			return userRepository.findByFullNameContainingIgnoreCaseOrEmailContainingIgnoreCase(q, q, pageable)
				.map(this::toResponse);
		}
		Long orgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
		if (orgId == null) {
			return Page.empty();
		}
		return userRepository
			.findByOrganizationIdAndFullNameContainingIgnoreCaseOrOrganizationIdAndEmailContainingIgnoreCase(orgId, q, orgId, q, pageable)
			.map(this::toResponse);
	}

	private UserResponse performUpdate(User user, UserRequest request) {
		if (!user.getEmail().equals(request.email()) && userRepository.existsByEmail(request.email())) {
			throw new IllegalArgumentException("Email déjà utilisé");
		}

		Organization organization = user.getOrganization();
		if (request.organizationId() != null) {
			organization = organizationRepository.findById(request.organizationId())
				.orElseThrow(() -> new EntityNotFoundException("Organisation introuvable avec l'identifiant : " + request.organizationId()));
		} else {
			organization = null;
		}

		user.setFullName(request.fullName());
		user.setEmail(request.email());
		user.setPermission(request.permission());
		user.setOrganization(organization);
		if (request.role() != null && !request.role().isBlank()) {
			user.setRole(request.role());
		}

		return toResponse(userRepository.save(user));
	}

	public UserResponse toResponse(User user) {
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
