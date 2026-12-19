package com.callfuel.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "admin_audit")
public class AdminAuditEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "actor_user_id", nullable = false) public UserEntity actor;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "provider_id", nullable = false) public ProviderEntity provider;
    @Column(nullable = false, length = 60) public String action;
    @Column(nullable = false, columnDefinition = "TEXT") public String details;
    @Column(name = "created_at", nullable = false) public Instant createdAt;
    public AdminAuditEntity() {}
}
