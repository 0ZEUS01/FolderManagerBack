package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.model.*;
import com.cid.foldermanagerback.repository.EntityPermissionRepository;
import com.cid.foldermanagerback.repository.UserPermissionRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class PermissionServiceImpl implements PermissionService {

    private final UserPermissionRepository userPermissionRepository;
    private final EntityPermissionRepository entityPermissionRepository;

    public PermissionServiceImpl(UserPermissionRepository userPermissionRepository,
                                EntityPermissionRepository entityPermissionRepository) {
        this.userPermissionRepository = userPermissionRepository;
        this.entityPermissionRepository = entityPermissionRepository;
    }

    @Override
    public boolean hasPermission(User user, Folder folder, PermissionType permissionType) {
        // Admin users bypass all permission checks
        if (user.isAdmin()) {
            return true;
        }
        
        PermissionResult result = getUserPermissions(user, folder);
        
        switch (permissionType) {
            case CREATE:
                return result.isCanCreate();
            case READ:
                return result.isCanRead();
            case UPDATE:
                return result.isCanUpdate();
            case DELETE:
                return result.isCanDelete();
            default:
                return false;
        }
    }

    @Override
    public UserPermission setUserPermission(User user, Folder folder, boolean canCreate, boolean canRead, 
                                           boolean canUpdate, boolean canDelete) {
        // Check if permission already exists
        Optional<UserPermission> existingPermission = userPermissionRepository.findByUserAndRootFolder(user, folder);
        
        UserPermission permission;
        if (existingPermission.isPresent()) {
            permission = existingPermission.get();
            permission.setCanCreate(canCreate);
            permission.setCanRead(canRead);
            permission.setCanUpdate(canUpdate);
            permission.setCanDelete(canDelete);
        } else {
            permission = new UserPermission(folder, user, canCreate, canRead, canUpdate, canDelete);
        }
        
        return userPermissionRepository.save(permission);
    }

    @Override
    public EntityPermission setEntityPermission(Entity entity, Folder folder, boolean canCreate, boolean canRead, 
                                              boolean canUpdate, boolean canDelete) {
        // Check if permission already exists
        Optional<EntityPermission> existingPermission = entityPermissionRepository.findByEntityAndRootFolder(entity, folder);
        
        EntityPermission permission;
        if (existingPermission.isPresent()) {
            permission = existingPermission.get();
            permission.setCanCreate(canCreate);
            permission.setCanRead(canRead);
            permission.setCanUpdate(canUpdate);
            permission.setCanDelete(canDelete);
        } else {
            permission = new EntityPermission(folder, entity, canCreate, canRead, canUpdate, canDelete);
        }
        
        return entityPermissionRepository.save(permission);
    }

    @Override
    public PermissionResult getUserPermissions(User user, Folder folder) {
        // Admins get full permissions on all folders
        if (user.isAdmin()) {
            return new PermissionResult(
                true, // canCreate
                true, // canRead
                true, // canUpdate
                true, // canDelete
                true  // isUserSpecific
            );
        }
        
        // First, check for user-specific permissions
        Optional<UserPermission> userPermission = userPermissionRepository.findByUserAndRootFolder(user, folder);
        
        if (userPermission.isPresent()) {
            UserPermission permission = userPermission.get();
            return new PermissionResult(
                permission.isCanCreate(),
                permission.isCanRead(),
                permission.isCanUpdate(),
                permission.isCanDelete(),
                true // User-specific permission
            );
        }
        
        // If no user-specific permission, check entity permissions
        if (user.getEntity() != null) {
            Optional<EntityPermission> entityPermission = 
                entityPermissionRepository.findByEntityAndRootFolder(user.getEntity(), folder);
            
            if (entityPermission.isPresent()) {
                EntityPermission permission = entityPermission.get();
                return new PermissionResult(
                    permission.isCanCreate(),
                    permission.isCanRead(),
                    permission.isCanUpdate(),
                    permission.isCanDelete(),
                    false // Entity-level permission
                );
            }
        }
        
        // If still no permissions found, check for inherited permissions from parent folders
        if (folder.getParentFolder() != null) {
            return getUserPermissions(user, folder.getParentFolder());
        }
        
        // No permissions found at any level
        return PermissionResult.denied();
    }
    
    @Override
    public List<UserPermission> getUserPermissionsForFolder(Folder folder) {
        return userPermissionRepository.findAllByRootFolder(folder);
    }
    
    @Override
    public List<EntityPermission> getEntityPermissionsForFolder(Folder folder) {
        return entityPermissionRepository.findAllByRootFolder(folder);
    }
    
    @Override
    public void removeUserPermission(User user, Folder folder) {
        Optional<UserPermission> permissionOpt = userPermissionRepository.findByUserAndRootFolder(user, folder);
        permissionOpt.ifPresent(userPermissionRepository::delete);
    }
    
    @Override
    public void removeEntityPermission(Entity entity, Folder folder) {
        Optional<EntityPermission> permissionOpt = entityPermissionRepository.findByEntityAndRootFolder(entity, folder);
        permissionOpt.ifPresent(entityPermissionRepository::delete);
    }
}
