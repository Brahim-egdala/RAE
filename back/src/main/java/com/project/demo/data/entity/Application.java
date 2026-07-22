package com.project.demo.data.entity;

import java.time.LocalDate;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "applications", indexes = {
	@Index(name = "idx_app_org_id", columnList = "organization_id"),
	@Index(name = "idx_app_os_id", columnList = "operating_system_id"),
	@Index(name = "idx_app_status", columnList = "status"),
	@Index(name = "idx_app_org_status", columnList = "organization_id, status")
})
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
	@Size(max = 255)
	@Column(nullable = false)
	private String name;

	@Column(columnDefinition = "text")
	private String description;

	@NotBlank
	@Size(max = 50)
	@Column(nullable = false)
	private String status;

	@Size(max = 100)
	@Column(name = "hosting_environment")
	private String hostingEnvironment;

	@Column(name = "start_date")
	private LocalDate startDate;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "organization_id", nullable = false)
	private Organization organization;

	@NotBlank
	@Size(max = 20)
	@Column(nullable = false)
	private String criticality;

	@NotBlank
	@Size(max = 100)
	@Column(unique = true, nullable = false)
	private String code;

	@Column(name = "production_date")
	private LocalDate productionDate;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "operating_system_id")
	private OperatingSystem operatingSystem;

	@Size(max = 2048)
	@Column(name = "logo_url")
	private String logoUrl;

	@Column(name = "technologies", columnDefinition = "text")
	private String technologies;

	@Column(name = "dependencies", columnDefinition = "text")
	private String dependencies;
}
