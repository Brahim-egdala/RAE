package com.project.demo.data.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.project.demo.data.entity.ApplicationTechnology;
import com.project.demo.data.entity.ApplicationTechnologyId;

public interface ApplicationTechnologyRepo extends JpaRepository<ApplicationTechnology, ApplicationTechnologyId> {

	@EntityGraph(attributePaths = {"application", "technology"})
	List<ApplicationTechnology> findByIdApplicationId(Long applicationId);

	@EntityGraph(attributePaths = {"application", "technology"})
	List<ApplicationTechnology> findByIdTechnologyId(Long technologyId);

	@Query("SELECT at FROM ApplicationTechnology at " +
		"JOIN FETCH at.application a " +
		"JOIN FETCH at.technology " +
		"WHERE a.organization.id = :orgId")
	List<ApplicationTechnology> findByOrganizationId(@Param("orgId") Long orgId);

	@Query("SELECT at FROM ApplicationTechnology at " +
		"JOIN FETCH at.application a " +
		"JOIN FETCH at.technology " +
		"WHERE at.id.technologyId = :techId AND a.organization.id = :orgId")
	List<ApplicationTechnology> findByIdTechnologyIdAndOrganizationId(@Param("techId") Long techId, @Param("orgId") Long orgId);

	@EntityGraph(attributePaths = {"application", "technology"})
	List<ApplicationTechnology> findAll();
}
