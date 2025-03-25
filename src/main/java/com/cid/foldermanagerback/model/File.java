package com.cid.foldermanagerback.model;

import jakarta.persistence.*;
import jakarta.persistence.Entity;
import lombok.*;

@Entity
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
public class File extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    
    private String path;
    
    private String contentType;
    
    private Long size;

    @ManyToOne
    @JoinColumn(name = "parent_folder_id", nullable = true)
    private Folder parentFolder;
}