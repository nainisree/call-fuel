package com.callfuel.repo;

import com.callfuel.domain.OutletStationAssignmentEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface OutletStationAssignmentRepository extends JpaRepository<OutletStationAssignmentEntity, Long> {
    List<OutletStationAssignmentEntity> findByOutlet_Id(Long outletId);
    boolean existsByOutlet_IdAndStation_Id(Long outletId, Long stationId);
}
