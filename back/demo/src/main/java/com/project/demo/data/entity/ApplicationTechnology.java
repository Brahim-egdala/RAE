package com.project.demo.data.entity;


import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "application_technologies", indexes = {
	@Index(name = "idx_apptech_app", columnList = "application_id"),
	@Index(name = "idx_apptech_tech", columnList = "technology_id")
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApplicationTechnology {

	@EmbeddedId
	private ApplicationTechnologyId id;

	@ManyToOne(fetch = FetchType.LAZY)
	@MapsId("applicationId")
	@JoinColumn(name = "application_id", nullable = false)
	private Application application;

	@ManyToOne(fetch = FetchType.LAZY)
	@MapsId("technologyId")
	@JoinColumn(name = "technology_id", nullable = false)
	private Technology technology;

	@Size(max = 100)
	private String version;
}
