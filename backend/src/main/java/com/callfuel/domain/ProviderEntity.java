package com.callfuel.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "provider")
public class ProviderEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(nullable = false, unique = true, length = 40) public String code;
    @Column(nullable = false, length = 120) public String name;
    @Column(nullable = false, length = 30) public String category;
    @Column(nullable = false) public boolean active;
    public ProviderEntity() {}
}
