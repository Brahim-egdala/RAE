package com.project.demo.data.repositories;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.project.demo.data.entity.Application;

public interface ApplicationRepo extends JpaRepository<Application, Long> {
    boolean existsByCode(String code);

    boolean existsByCodeAndIdNot(String code, Long id);

    @EntityGraph(attributePaths = {"organization", "operatingSystem"})
    List<Application> findByOrganizationId(Long organizationId);

    @EntityGraph(attributePaths = {"organization", "operatingSystem"})
    Page<Application> findByOrganizationId(Long organizationId, Pageable pageable);

    long countByOrganizationId(Long organizationId);

    long countByOrganizationIdAndStatus(Long organizationId, String status);

    long countByStatus(String status);

    @EntityGraph(attributePaths = {"organization", "operatingSystem"})
    Page<Application> findByNameContainingIgnoreCase(String name, Pageable pageable);

    @EntityGraph(attributePaths = {"organization", "operatingSystem"})
    Page<Application> findByOrganizationIdAndNameContainingIgnoreCase(Long organizationId, String name, Pageable pageable);

    @Query("SELECT a.id, a.name, a.description, a.organization.id, a.organization.name FROM Application a " +
           "WHERE a.organization.id = :orgId AND " +
           "(LOWER(a.name) LIKE :q OR LOWER(a.description) LIKE :q OR LOWER(a.code) LIKE :q)")
    List<Object[]> searchByOrg(@Param("orgId") Long orgId, @Param("q") String q);

    @Query("SELECT a.id, a.name, a.description, a.organization.id, a.organization.name FROM Application a " +
           "WHERE LOWER(a.name) LIKE :q OR LOWER(a.description) LIKE :q OR LOWER(a.code) LIKE :q")
    List<Object[]> searchAll(@Param("q") String q);
}
