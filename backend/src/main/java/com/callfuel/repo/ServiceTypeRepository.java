package com.callfuel.repo;
import com.callfuel.domain.ServiceTypeEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface ServiceTypeRepository extends JpaRepository<ServiceTypeEntity, Long> {
    List<ServiceTypeEntity> findByProviderId(Long providerId);
}
