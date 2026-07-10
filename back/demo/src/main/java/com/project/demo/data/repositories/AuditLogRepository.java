package com.project.demo.data.repositories;

import org.springframework.data.jpa.repository.JpaRepository;

import com.project.demo.data.entity.AuditLog;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
}
