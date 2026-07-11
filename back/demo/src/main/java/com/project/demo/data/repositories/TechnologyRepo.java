package com.project.demo.data.repositories;

import org.springframework.data.jpa.repository.JpaRepository;

import com.project.demo.data.entity.Technology;

public interface TechnologyRepo extends JpaRepository<Technology, Long> {
    boolean existsByName(String name);

    boolean existsByNameAndIdNot(String name, Long id);
}
