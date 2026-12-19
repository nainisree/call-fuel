package com.callfuel.repo;

import com.callfuel.domain.AdminAuditEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AdminAuditRepository extends JpaRepository<AdminAuditEntity, Long> {
    Optional<AdminAuditEntity> findTopByOrderByIdDesc();
}
