package com.project.demo.data.repositories;

import org.springframework.data.jpa.repository.JpaRepository;

import com.project.demo.data.entity.OperatingSystem;

public interface OperatingSystemRepo extends JpaRepository<OperatingSystem, Long> {
    boolean existsByName(String name);

    boolean existsByNameAndIdNot(String name, Long id);
}
