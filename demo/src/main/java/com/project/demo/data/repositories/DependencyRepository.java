package com.project.demo.data.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.project.demo.data.entity.Dependency;

@Repository
public interface DependencyRepository extends JpaRepository<Dependency, Long> {

	List<Dependency> findBySourceApplicationId(Long applicationId);

	List<Dependency> findByTargetApplicationId(Long applicationId);

	List<Dependency> findByDependencyTypeId(Long dependencyTypeId);
}
