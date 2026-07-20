package com.project.demo.data.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.project.demo.data.entity.Notification;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByOrganizationIdAndRecipientIdIsNullOrderByCreatedAtDesc(Long organizationId);
    long countByOrganizationIdAndRecipientIdIsNullAndReadFalse(Long organizationId);
    List<Notification> findByRecipientIdOrderByCreatedAtDesc(Long recipientId);
    long countByRecipientIdAndReadFalse(Long recipientId);
}
