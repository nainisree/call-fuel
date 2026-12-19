package com.callfuel.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "vehicle")
public class VehicleEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "user_id", nullable = false) public UserEntity user;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 32) public VehicleType type;
    @Column(nullable = false, length = 80) public String make;
    @Column(nullable = false, length = 80) public String model;
    @Column(name = "registration_number", length = 20) public String registrationNumber;
    @Column(name = "created_at", nullable = false) public Instant createdAt;
    public VehicleEntity() {}
}
