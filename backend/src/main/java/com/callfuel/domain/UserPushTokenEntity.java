package com.callfuel.domain;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "user_push_token")
public class UserPushTokenEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    public UserEntity user;

    @Column(nullable = false, unique = true, length = 255)
    public String token;

    @Column(nullable = false, length = 10)
    public String platform;

    @Column(name = "created_at", nullable = false)
    public Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    public Instant updatedAt;

    public UserPushTokenEntity() {}
}
