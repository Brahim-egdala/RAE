package com.project.demo.data.repositories;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.project.demo.data.entity.PrivateMessage;

@Repository
public interface PrivateMessageRepository extends JpaRepository<PrivateMessage, Long> {
    List<PrivateMessage> findByRecipientIdOrderByCreatedAtDesc(Long recipientId);
    List<PrivateMessage> findBySenderIdOrderByCreatedAtDesc(Long senderId);
    long countByRecipientIdAndReadFalse(Long recipientId);
}
