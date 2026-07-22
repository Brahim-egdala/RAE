package com.project.demo.services;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.demo.data.entity.AuditLog;
import com.project.demo.data.repositories.AuditLogRepository;

@Service
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public AuditService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional
    public void log(String action, String actorEmail, String details, String ipAddress) {
        AuditLog log = AuditLog.builder()
            .action(action)
            .actorEmail(actorEmail)
            .details(details)
            .ipAddress(ipAddress)
            .build();
        auditLogRepository.save(log);
    }
}
