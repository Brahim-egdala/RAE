package com.project.demo.data.repositories;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.project.demo.data.entity.Organization;

@Repository
public interface OrganizationRepository extends JpaRepository<Organization, Long> {

	boolean existsByName(String name);

	boolean existsByNameAndIdNot(String name, Long id);

	long countByActive(boolean active);

	Page<Organization> findByNameContainingIgnoreCase(String name, Pageable pageable);
}
