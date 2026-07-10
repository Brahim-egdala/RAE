package com.project.demo.data.repositories;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.project.demo.data.entity.DependencyType;

@Repository
public interface DependencyTypeRepository extends JpaRepository<DependencyType, Long> {

	Optional<DependencyType> findByType(String type);

	boolean existsByType(String type);
}
