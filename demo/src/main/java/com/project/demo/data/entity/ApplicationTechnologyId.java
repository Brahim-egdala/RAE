package com.project.demo.data.entity;


import java.io.Serializable;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode
public class ApplicationTechnologyId implements Serializable {

	private static final long serialVersionUID = 1L;

	@Column(name = "application_id")
	private Long applicationId;

	@Column(name = "technology_id")
	private Long technologyId;
}
