package com.project.demo.data.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.project.demo.data.entity.Dependency;

@Repository
public interface DependencyRepository extends JpaRepository<Dependency, Long> {
    boolean existsBySourceApplicationIdAndTargetApplicationId(Long sourceId, Long targetId);

    boolean existsByTargetApplicationId(Long applicationId);

	@EntityGraph(attributePaths = {"sourceApplication", "targetApplication", "dependencyType"})
	List<Dependency> findBySourceApplicationId(Long applicationId);

	@EntityGraph(attributePaths = {"sourceApplication", "targetApplication", "dependencyType"})
	List<Dependency> findByTargetApplicationId(Long applicationId);

	List<Dependency> findByDependencyTypeId(Long dependencyTypeId);

	@Query("SELECT d FROM Dependency d " +
		"JOIN FETCH d.sourceApplication sa " +
		"JOIN FETCH d.targetApplication ta " +
		"LEFT JOIN FETCH d.dependencyType " +
		"WHERE sa.organization.id = :orgId OR ta.organization.id = :orgId")
	List<Dependency> findByOrganizationId(@Param("orgId") Long orgId);

	@Query("SELECT d FROM Dependency d " +
		"JOIN FETCH d.sourceApplication " +
		"JOIN FETCH d.targetApplication " +
		"LEFT JOIN FETCH d.dependencyType")
	List<Dependency> findAllWithJoins();

	@Query("SELECT COALESCE(dt.type, 'Non classé'), COUNT(d) FROM Dependency d LEFT JOIN d.dependencyType dt GROUP BY dt.type ORDER BY dt.type")
	List<Object[]> countByDependencyType();
}
