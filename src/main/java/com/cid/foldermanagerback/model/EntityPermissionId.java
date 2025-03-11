package com.cid.foldermanagerback.model;

import java.io.Serializable;
import java.util.Objects;

public class EntityPermissionId implements Serializable {
    private Long rootFolder; // Corresponds to Folder's id
    private Long entity;     // Corresponds to Entity's id

    public EntityPermissionId() {}

    public EntityPermissionId(Long rootFolder, Long entity) {
        this.rootFolder = rootFolder;
        this.entity = entity;
    }

    public Long getRootFolder() {
        return rootFolder;
    }

    public void setRootFolder(Long rootFolder) {
        this.rootFolder = rootFolder;
    }

    public Long getEntity() {
        return entity;
    }

    public void setEntity(Long entity) {
        this.entity = entity;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof EntityPermissionId)) return false;
        EntityPermissionId that = (EntityPermissionId) o;
        return Objects.equals(rootFolder, that.rootFolder) &&
                Objects.equals(entity, that.entity);
    }

    @Override
    public int hashCode() {
        return Objects.hash(rootFolder, entity);
    }
}
