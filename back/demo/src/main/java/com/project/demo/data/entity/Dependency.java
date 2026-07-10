package com.project.demo.data.entity;


import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "dependencies", indexes = {
	@Index(name = "idx_dep_source", columnList = "source_application_id"),
	@Index(name = "idx_dep_target", columnList = "target_application_id"),
	@Index(name = "idx_dep_type", columnList = "dependency_type_id")
}, uniqueConstraints = {
	@UniqueConstraint(name = "uq_dep_source_target", columnNames = {"source_application_id", "target_application_id"})
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Dependency {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@NotNull
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "source_application_id", nullable = false)
	private Application sourceApplication;

	@NotNull
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "target_application_id", nullable = false)
	private Application targetApplication;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "dependency_type_id")
	private DependencyType dependencyType;

	@jakarta.persistence.Column(name = "relationship_type")
	private String relationshipType;

	@jakarta.persistence.Column(name = "description", columnDefinition = "TEXT")
	private String description;
}
