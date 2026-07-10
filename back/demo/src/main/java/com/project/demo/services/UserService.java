package com.project.demo.services;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.demo.auth.UnauthorizedException;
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
	private final PasswordEncoder passwordEncoder;

	public UserService(UserRepository userRepository, OrganizationRepository organizationRepository, PasswordEncoder passwordEncoder) {
		this.userRepository = userRepository;
		this.organizationRepository = organizationRepository;
		this.passwordEncoder = passwordEncoder;
	}

	@Transactional(readOnly = true)
	public Page<UserResponse> findAll(User currentUser, Pageable pageable) {
		if ("GLOBAL_ADMIN".equals(currentUser.getRole())) {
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

		if ("GLOBAL_ADMIN".equals(currentUser.getRole())) {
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
		if (userRepository.existsByEmail(request.email())) {
			throw new IllegalArgumentException("Email déjà utilisé");
		}

		String targetRole = request.role();

		if ("GLOBAL_ADMIN".equals(targetRole) && !"GLOBAL_ADMIN".equals(currentUser.getRole())) {
			throw new UnauthorizedException("Seul un GLOBAL_ADMIN peut créer un autre GLOBAL_ADMIN");
		}

		if ("ORGANIZATION_ADMIN".equals(currentUser.getRole())) {
			Long currentOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			if (currentOrgId == null) {
				throw new UnauthorizedException("Vous n'êtes rattaché à aucune organisation");
			}
			if (request.organizationId() == null || !currentOrgId.equals(request.organizationId())) {
				throw new UnauthorizedException("Vous ne pouvez créer des utilisateurs que dans votre organisation");
			}
			if ("GLOBAL_ADMIN".equals(targetRole)) {
				throw new UnauthorizedException("Vous ne pouvez pas créer un GLOBAL_ADMIN");
			}
		}

		if ("GLOBAL_ADMIN".equals(currentUser.getRole()) && request.organizationId() != null) {
			if (!"ORGANIZATION_ADMIN".equals(targetRole) && !"USER".equals(targetRole)) {
				throw new IllegalArgumentException("Un GLOBAL_ADMIN ne peut créer que des ORGANIZATION_ADMIN ou USER");
			}
		}

		Organization organization = null;
		if (request.organizationId() != null) {
			organization = organizationRepository.findById(request.organizationId())
				.orElseThrow(() -> new EntityNotFoundException("Organisation introuvable avec l'identifiant : " + request.organizationId()));
		}

		if ("USER".equals(targetRole) && organization == null) {
			throw new IllegalArgumentException("Un utilisateur avec le rôle USER doit être rattaché à une organisation");
		}

		User user = User.builder()
			.fullName(request.fullName())
			.email(request.email())
			.password(passwordEncoder.encode(request.password()))
			.role(targetRole)
			.permission("USER".equals(targetRole) ? (request.permission() != null ? request.permission() : "READ_ONLY") : null)
			.organization(organization)
			.active(true)
			.build();

		return toResponse(userRepository.save(user));
	}

	@Transactional
	public UserResponse update(Long id, UserRequest request, User currentUser) {
		User target = userRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable avec l'identifiant : " + id));

		if ("GLOBAL_ADMIN".equals(currentUser.getRole())) {
			return performUpdate(target, request);
		}

		if ("ORGANIZATION_ADMIN".equals(currentUser.getRole())) {
			Long currentOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			Long targetOrgId = target.getOrganization() != null ? target.getOrganization().getId() : null;
			if (currentOrgId == null || !currentOrgId.equals(targetOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez modifier que les utilisateurs de votre organisation");
			}
			if ("GLOBAL_ADMIN".equals(request.role())) {
				throw new UnauthorizedException("Vous ne pouvez pas attribuer le rôle GLOBAL_ADMIN");
			}
			return performUpdate(target, request);
		}

		throw new UnauthorizedException("Accès refusé");
	}

	@Transactional
	public void activate(Long id, User currentUser) {
		User target = userRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable avec l'identifiant : " + id));

		if ("GLOBAL_ADMIN".equals(currentUser.getRole())) {
			target.setActive(true);
			userRepository.save(target);
			return;
		}

		if ("ORGANIZATION_ADMIN".equals(currentUser.getRole())) {
			Long currentOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			Long targetOrgId = target.getOrganization() != null ? target.getOrganization().getId() : null;
			if (currentOrgId == null || !currentOrgId.equals(targetOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez activer que les utilisateurs de votre organisation");
			}
			if ("GLOBAL_ADMIN".equals(target.getRole())) {
				throw new UnauthorizedException("Vous ne pouvez pas activer un GLOBAL_ADMIN");
			}
			target.setActive(true);
			userRepository.save(target);
			return;
		}

		throw new UnauthorizedException("Accès refusé");
	}

	@Transactional
	public void deactivate(Long id, User currentUser) {
		User target = userRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable avec l'identifiant : " + id));

		if ("GLOBAL_ADMIN".equals(currentUser.getRole())) {
			if (id.equals(currentUser.getId())) {
				throw new IllegalArgumentException("Vous ne pouvez pas désactiver votre propre compte");
			}
			target.setActive(false);
			userRepository.save(target);
			return;
		}

		if ("ORGANIZATION_ADMIN".equals(currentUser.getRole())) {
			Long currentOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			Long targetOrgId = target.getOrganization() != null ? target.getOrganization().getId() : null;
			if (currentOrgId == null || !currentOrgId.equals(targetOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez désactiver que les utilisateurs de votre organisation");
			}
			if ("GLOBAL_ADMIN".equals(target.getRole())) {
				throw new UnauthorizedException("Vous ne pouvez pas désactiver un GLOBAL_ADMIN");
			}
			target.setActive(false);
			userRepository.save(target);
			return;
		}

		throw new UnauthorizedException("Accès refusé");
	}

	@Transactional
	public void delete(Long id, User currentUser) {
		User target = userRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable avec l'identifiant : " + id));

		if ("GLOBAL_ADMIN".equals(currentUser.getRole())) {
			if (id.equals(currentUser.getId())) {
				throw new IllegalArgumentException("Vous ne pouvez pas supprimer votre propre compte");
			}
			userRepository.deleteById(id);
			return;
		}

		if ("ORGANIZATION_ADMIN".equals(currentUser.getRole())) {
			Long currentOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			Long targetOrgId = target.getOrganization() != null ? target.getOrganization().getId() : null;
			if (currentOrgId == null || !currentOrgId.equals(targetOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez supprimer que les utilisateurs de votre organisation");
			}
			if ("GLOBAL_ADMIN".equals(target.getRole())) {
				throw new UnauthorizedException("Vous ne pouvez pas supprimer un GLOBAL_ADMIN");
			}
			userRepository.deleteById(id);
			return;
		}

		throw new UnauthorizedException("Accès refusé");
	}

	@Transactional(readOnly = true)
	public Page<UserResponse> search(String q, User currentUser, Pageable pageable) {
		if ("GLOBAL_ADMIN".equals(currentUser.getRole())) {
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
		if (request.password() != null && !request.password().isBlank()) {
			user.setPassword(passwordEncoder.encode(request.password()));
		}
		user.setRole(request.role());
		user.setPermission("USER".equals(request.role()) ? (request.permission() != null ? request.permission() : user.getPermission()) : null);
		user.setOrganization(organization);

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
