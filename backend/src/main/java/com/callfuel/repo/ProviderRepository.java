package com.callfuel.repo;
import com.callfuel.domain.ProviderEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
public interface ProviderRepository extends JpaRepository<ProviderEntity, Long> {
    Optional<ProviderEntity> findByCodeIgnoreCase(String code);
}
