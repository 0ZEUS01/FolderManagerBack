package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.model.*;

import java.util.List;

public interface PermissionService {
    // Check permissions for a given user on a folder
    boolean hasPermission(User user, Folder folder, PermissionType permissionType);
    
    // Create or update user-specific permissions
    UserPermission setUserPermission(User user, Folder folder, boolean canCreate, boolean canRead, boolean canUpdate, boolean canDelete);
    
    // Create or update entity-specific permissions
    EntityPermission setEntityPermission(Entity entity, Folder folder, boolean canCreate, boolean canRead, boolean canUpdate, boolean canDelete);
    
    // Get permissions for a user on a folder
    PermissionResult getUserPermissions(User user, Folder folder);
    
    // Get all user permissions for a folder
    List<UserPermission> getUserPermissionsForFolder(Folder folder);
    
    // Get all entity permissions for a folder
    List<EntityPermission> getEntityPermissionsForFolder(Folder folder);
    
    // Remove user permission for a folder
    void removeUserPermission(User user, Folder folder);
    
    // Remove entity permission for a folder
    void removeEntityPermission(Entity entity, Folder folder);
}
