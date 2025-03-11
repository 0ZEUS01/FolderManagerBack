package com.cid.foldermanagerback.model;

import java.io.Serializable;
import java.util.Objects;

public class UserPermissionId implements Serializable {
    private Long rootFolder; // Corresponds to Folder's id
    private Long user;       // Corresponds to User's id

    public UserPermissionId() {}

    public UserPermissionId(Long rootFolder, Long user) {
        this.rootFolder = rootFolder;
        this.user = user;
    }

    public Long getRootFolder() {
        return rootFolder;
    }

    public void setRootFolder(Long rootFolder) {
        this.rootFolder = rootFolder;
    }

    public Long getUser() {
        return user;
    }

    public void setUser(Long user) {
        this.user = user;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof UserPermissionId)) return false;
        UserPermissionId that = (UserPermissionId) o;
        return Objects.equals(rootFolder, that.rootFolder) &&
                Objects.equals(user, that.user);
    }

    @Override
    public int hashCode() {
        return Objects.hash(rootFolder, user);
    }
}
