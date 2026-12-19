package com.callfuel.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "service_type")
public class ServiceTypeEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "provider_id", nullable = false) public ProviderEntity provider;
    @Column(nullable = false, length = 40) public String code;
    @Column(nullable = false, length = 100) public String name;
    public ServiceTypeEntity() {}
}
