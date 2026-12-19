package com.callfuel.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "station")
public class StationEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "provider_id", nullable = false) public ProviderEntity provider;
    @Column(nullable = false, length = 160) public String name;
    @Column(nullable = false, length = 300) public String address;
    @Column(nullable = false, length = 100) public String city;
    @Column(nullable = false, length = 100) public String state;
    @Column(nullable = false) public double latitude;
    @Column(nullable = false) public double longitude;
    @Column(nullable = false) public boolean available = true;
    @Column(name = "operating_hours", nullable = false, length = 80) public String operatingHours = "24 hours";
    @Column(name = "price_per_unit", precision = 10, scale = 2) public java.math.BigDecimal pricePerUnit;
    @Column(name = "updated_at", nullable = false) public Instant updatedAt;
    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "station_service", joinColumns = @JoinColumn(name = "station_id"),
            inverseJoinColumns = @JoinColumn(name = "service_type_id"))
    public Set<ServiceTypeEntity> services = new HashSet<>();
    public StationEntity() {}
}
