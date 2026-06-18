package com.project.demo.data.repositories;

import org.springframework.data.jpa.repository.JpaRepository;

import com.project.demo.data.entity.Application;

public interface ApplicationRepo extends JpaRepository<Application, Long> {
}
