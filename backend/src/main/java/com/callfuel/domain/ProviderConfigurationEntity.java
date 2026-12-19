package com.callfuel.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "provider_configuration")
public class ProviderConfigurationEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "provider_id", nullable = false, unique = true) public ProviderEntity provider;
    @Column(name = "integration_mode", nullable = false, length = 10) public String integrationMode;
    @Column(name = "base_url", nullable = false, length = 500) public String baseUrl;
    @Column(name = "timeout_ms", nullable = false) public int timeoutMs;
    @Column(name = "auth_mode", nullable = false, length = 30) public String authMode;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "updated_by") public UserEntity updatedBy;
    @Column(name = "updated_at", nullable = false) public Instant updatedAt;
    public ProviderConfigurationEntity() {}
}
