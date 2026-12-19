package com.callfuel.repo;

import com.callfuel.domain.ProviderConfigurationEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ProviderConfigurationRepository extends JpaRepository<ProviderConfigurationEntity, Long> {
    Optional<ProviderConfigurationEntity> findByProvider_Id(Long providerId);
}
