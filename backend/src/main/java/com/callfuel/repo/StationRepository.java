package com.callfuel.repo;
import com.callfuel.domain.StationEntity;
import org.springframework.data.jpa.repository.JpaRepository;
public interface StationRepository extends JpaRepository<StationEntity, Long> {
    java.util.Optional<StationEntity> findByName(String name);
}
