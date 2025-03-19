package com.cid.foldermanagerback.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@jakarta.persistence.Entity
@Table(name = "entity_permission")
@IdClass(EntityPermissionId.class)
@Getter
@Setter
@NoArgsConstructor
public class EntityPermission extends BaseEntity {

    @Id
    @ManyToOne
    @JoinColumn(name = "root_folder_id", nullable = false)
    private Folder rootFolder;

    @Id
    @ManyToOne
    @JoinColumn(name = "entity_id", nullable = false)
    private Entity entity;

    private boolean canCreate;
    private boolean canRead;
    private boolean canUpdate;
    private boolean canDelete;

    public EntityPermission(Folder rootFolder, Entity entity, boolean canCreate, boolean canRead, boolean canUpdate, boolean canDelete) {
        this.rootFolder = rootFolder;
        this.entity = entity;
        this.canCreate = canCreate;
        this.canRead = canRead;
        this.canUpdate = canUpdate;
        this.canDelete = canDelete;
    }
}
