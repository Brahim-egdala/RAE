package com.project.demo.data.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.project.demo.data.entity.ApplicationTechnology;
import com.project.demo.data.entity.ApplicationTechnologyId;

public interface ApplicationTechnologyRepo extends JpaRepository<ApplicationTechnology, ApplicationTechnologyId> {

	List<ApplicationTechnology> findByIdApplicationId(Long applicationId);

	List<ApplicationTechnology> findByIdTechnologyId(Long technologyId);
}
