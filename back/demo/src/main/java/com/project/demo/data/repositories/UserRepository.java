package com.project.demo.data.repositories;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.project.demo.data.entity.User;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

	@EntityGraph(attributePaths = {"organization"})
	Optional<User> findByEmail(String email);

	@EntityGraph(attributePaths = {"organization"})
	@Query("SELECT u FROM User u WHERE LOWER(u.email) = LOWER(:email)")
	Optional<User> findByEmailIgnoreCase(@Param("email") String email);

	boolean existsByEmail(String email);

	boolean existsByRoleAndOrganizationId(String role, Long organizationId);

	List<User> findByOrganizationId(Long organizationId);

	@EntityGraph(attributePaths = {"organization"})
	Page<User> findByOrganizationId(Long organizationId, Pageable pageable);

	long countByOrganizationId(Long organizationId);

	@EntityGraph(attributePaths = {"organization"})
	Page<User> findByFullNameContainingIgnoreCaseOrEmailContainingIgnoreCase(String name, String email, Pageable pageable);

	@EntityGraph(attributePaths = {"organization"})
	Page<User> findByOrganizationIdAndFullNameContainingIgnoreCaseOrOrganizationIdAndEmailContainingIgnoreCase(
		Long orgId1, String name, Long orgId2, String email, Pageable pageable);

	long countByActive(boolean active);

	@Query("SELECT o.id FROM User u JOIN u.organization o WHERE u.id = :id")
	Optional<Long> findOrganizationIdById(@Param("id") Long id);
}
