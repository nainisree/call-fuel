package com.callfuel.repo;
import com.callfuel.domain.VehicleEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
public interface VehicleRepository extends JpaRepository<VehicleEntity, Long> {
    List<VehicleEntity> findByUserId(Long userId);
    Optional<VehicleEntity> findByIdAndUserId(Long id, Long userId);
}
