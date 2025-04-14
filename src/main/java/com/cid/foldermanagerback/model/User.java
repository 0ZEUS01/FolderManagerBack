package com.cid.foldermanagerback.model;

import jakarta.persistence.*;
import lombok.*;

@jakarta.persistence.Entity
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Table(name = "users")
public class User extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String username;
    private String email;
    private String password;
    private String firstName = "User";
    private String lastName = "Unknown";
    private String poste;
    private boolean isAdmin = false;
    private boolean isDisabled = false;

    @ManyToOne
    @JoinColumn(name = "entity_id", nullable = false)
    private Entity entity;
}