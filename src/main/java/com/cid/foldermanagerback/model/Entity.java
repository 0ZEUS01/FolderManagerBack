package com.cid.foldermanagerback.model;

import jakarta.persistence.*;
import lombok.*;

import java.util.List;

@jakarta.persistence.Entity
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
public class Entity extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    
    private String description;

    @ManyToOne
    @JoinColumn(name = "parent_entity_id")
    private Entity parentEntity;

    @OneToMany(mappedBy = "parentEntity")
    private List<Entity> subEntities;
    
    @OneToMany(mappedBy = "entity")
    private List<User> users;
}