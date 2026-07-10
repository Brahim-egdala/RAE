package com.project.demo.data.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "users")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class User {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@NotBlank
	@Size(max = 255)
	@Column(name = "full_name", nullable = false)
	private String fullName;

	@Email
	@NotBlank
	@Size(max = 254)
	@Column(nullable = false, unique = true)
	private String email;

	@NotBlank
	@Size(min = 8, max = 255)
	@Column(nullable = false)
	private String password;

	@NotBlank
	@Size(max = 50)
	@Column(nullable = false)
	private String role;

	@Size(max = 255)
	@Column(name = "permission")
	private String permission;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "organization_id")
	private Organization organization;

	@Column(nullable = false)
	@Builder.Default
	private boolean active = true;
}
