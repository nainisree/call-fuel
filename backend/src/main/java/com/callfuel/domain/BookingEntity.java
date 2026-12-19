package com.callfuel.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "booking")
public class BookingEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "user_id", nullable = false) public UserEntity user;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "station_id", nullable = false) public StationEntity station;
    @Column(name = "service_code", nullable = false, length = 40) public String serviceCode;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "vehicle_id") public VehicleEntity vehicle;
    @Column(name = "scheduled_at") public Instant scheduledAt;
    @Column(nullable = false, length = 30) public String status;
    @Column(name = "payment_status", nullable = false, length = 30) public String paymentStatus;
    @Column(name = "created_at", nullable = false) public Instant createdAt;
    public BookingEntity() {}
}
