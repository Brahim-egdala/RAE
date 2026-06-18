package com.project.demo.services;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.demo.data.entity.Organization;
import com.project.demo.data.entity.User;
import com.project.demo.data.repositories.OrganizationRepository;
import com.project.demo.data.repositories.UserRepository;
import com.project.demo.dto.UserRequest;
import com.project.demo.dto.UserResponse;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class UserService {

	private final UserRepository userRepository;
	private final OrganizationRepository organizationRepository;

	public List<UserResponse> findAll() {
		return userRepository.findAll().stream()
			.map(this::toResponse)
			.toList();
	}

	public UserResponse findById(Long id) {
		return userRepository.findById(id)
			.map(this::toResponse)
			.orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable avec l'identifiant : " + id));
	}

	@Transactional
	public UserResponse create(UserRequest request) {
		if (userRepository.existsByEmail(request.email())) {
			throw new IllegalArgumentException("Email déjà utilisé");
		}

		Organization organization = null;
		if (request.organizationId() != null) {
			organization = organizationRepository.findById(request.organizationId())
				.orElseThrow(() -> new EntityNotFoundException("Organisation introuvable avec l'identifiant : " + request.organizationId()));
		}

		User user = User.builder()
			.fullName(request.fullName())
			.email(request.email())
			.password(request.password())
			.role(request.role())
			.organization(organization)
			.build();

		return toResponse(userRepository.save(user));
	}

	@Transactional
	public UserResponse update(Long id, UserRequest request) {
		User user = userRepository.findById(id)
			.orElseThrow(() -> new EntityNotFoundException("Utilisateur introuvable avec l'identifiant : " + id));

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
		user.setPassword(request.password());
		user.setRole(request.role());
		user.setOrganization(organization);

		return toResponse(userRepository.save(user));
	}

	@Transactional
	public void delete(Long id) {
		if (!userRepository.existsById(id)) {
			throw new EntityNotFoundException("Utilisateur introuvable avec l'identifiant : " + id);
		}
		userRepository.deleteById(id);
	}

	public UserResponse toResponse(User user) {
		return new UserResponse(
			user.getId(),
			user.getFullName(),
			user.getEmail(),
			user.getRole(),
			user.getOrganization() != null ? user.getOrganization().getId() : null
		);
	}
}
