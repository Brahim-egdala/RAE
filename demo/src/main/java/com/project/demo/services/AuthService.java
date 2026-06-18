package com.project.demo.services;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.demo.data.entity.User;
import com.project.demo.data.repositories.OrganizationRepository;
import com.project.demo.data.repositories.UserRepository;
import com.project.demo.dto.AuthResponse;
import com.project.demo.dto.LoginRequest;
import com.project.demo.dto.RegisterRequest;

import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthService {

	private final UserRepository userRepository;
	private final OrganizationRepository organizationRepository;

	@Transactional
	public AuthResponse register(RegisterRequest request) {
		if (userRepository.existsByEmail(request.email())) {
			throw new IllegalArgumentException("Email  exist deja");
		}

		User user = User.builder()
			.fullName(request.fullName())
			.email(request.email())
			.password(request.password())
			.role("USER")
			.organization(request.organizationId() != null
				? organizationRepository.findById(request.organizationId())
					.orElseThrow(() -> new EntityNotFoundException("Organisation introuvable avec cet identifiant: " + request.organizationId()))
				: null)
			.build();

		user = userRepository.save(user);

		return toAuthResponse(user);
	}

	public AuthResponse login(LoginRequest request) {
		User user = userRepository.findByEmail(request.email())
			.orElseThrow(() -> new IllegalArgumentException("Email ou mot de passe invalide"));

		if (!user.getPassword().equals(request.password())) {
			throw new IllegalArgumentException("Email ou mot de passe invalide");
		}

		return toAuthResponse(user);
	}

	private AuthResponse toAuthResponse(User user) {
		return new AuthResponse(
			user.getId(),
			user.getFullName(),
			user.getEmail(),
			user.getRole(),
			user.getOrganization() != null ? user.getOrganization().getId() : null
		);
	}
}
