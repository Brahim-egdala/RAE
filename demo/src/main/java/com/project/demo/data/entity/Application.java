package com.project.demo.data.entity;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "applications")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Application {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@NotBlank
	@Column(nullable = false)
	private String name;

	@Column(columnDefinition = "text")
	private String description;

	private String status;

	@Column(name = "hosting_environment")
	private String hostingEnvironment;

	@Column(name = "start_date")
	private LocalDate startDate;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "organization_id", nullable = false)
	private Organization organization;

	private String criticality;

	@Column(unique = true)
	private String code;

	@Column(name = "production_date")
	private LocalDate productionDate;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "operating_system_id")
	private OperatingSystem operatingSystem;

	@Column(name = "logo_url")
	private String logoUrl;
}
g