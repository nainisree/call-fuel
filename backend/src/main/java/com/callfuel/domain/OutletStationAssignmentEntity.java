package com.callfuel.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "outlet_station_assignment",
        uniqueConstraints = @UniqueConstraint(columnNames = {"outlet_user_id", "station_id"}))
public class OutletStationAssignmentEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "outlet_user_id", nullable = false) public UserEntity outlet;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "station_id", nullable = false) public StationEntity station;
    public OutletStationAssignmentEntity() {}
}
