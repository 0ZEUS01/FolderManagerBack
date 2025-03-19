package com.cid.foldermanagerback.model;

import jakarta.persistence.*;
import jakarta.persistence.Entity;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "user_permission")
@IdClass(UserPermissionId.class)
@Getter
@Setter
@NoArgsConstructor
public class UserPermission extends BaseEntity {

    @Id
    @ManyToOne
    @JoinColumn(name = "root_folder_id", nullable = false)
    private Folder rootFolder;

    @Id
    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    private boolean canCreate;
    private boolean canRead;
    private boolean canUpdate;
    private boolean canDelete;

    public UserPermission(Folder rootFolder, User user, boolean canCreate, boolean canRead, boolean canUpdate, boolean canDelete) {
        this.rootFolder = rootFolder;
        this.user = user;
        this.canCreate = canCreate;
        this.canRead = canRead;
        this.canUpdate = canUpdate;
        this.canDelete = canDelete;
    }
}
