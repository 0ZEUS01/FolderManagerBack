package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.exception.ResourceNotFoundException;
import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.PermissionType;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.model.UserPermission;
import com.cid.foldermanagerback.model.EntityPermission;
import com.cid.foldermanagerback.repository.FolderRepository;
import com.cid.foldermanagerback.repository.AccessHistoryRepository;
import com.cid.foldermanagerback.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class FolderServiceImpl implements FolderService {

    private final FolderRepository folderRepository;
    private final PermissionService permissionService;
    private final AccessHistoryRepository accessHistoryRepository;
    private final UserRepository userRepository;

    public FolderServiceImpl(FolderRepository folderRepository, 
                           PermissionService permissionService,
                           AccessHistoryRepository accessHistoryRepository,
                           UserRepository userRepository) {
        this.folderRepository = folderRepository;
        this.permissionService = permissionService;
        this.accessHistoryRepository = accessHistoryRepository;
        this.userRepository = userRepository;
    }

    @Override
    public Folder createFolder(Folder folder, User user) {
        // Check parent folder permissions if it exists
        if (folder.getParentFolder() != null) {
            Long parentId = folder.getParentFolder().getId();
            Optional<Folder> parentFolder = folderRepository.findById(parentId);
            
            if (parentFolder.isPresent()) {
                if (!permissionService.hasPermission(user, parentFolder.get(), PermissionType.CREATE)) {
                    throw new SecurityException("User does not have CREATE permission for the parent folder");
                }
            } else {
                throw new IllegalArgumentException("Parent folder not found");
            }
        }
        
        // Save the folder first
        Folder savedFolder = folderRepository.save(folder);
        
        // If this is a root folder (no parent), automatically grant full permissions to the creator
        if (folder.getParentFolder() == null) {
            permissionService.setUserPermission(user, savedFolder, true, true, true, true);
        }
        
        return savedFolder;
    }

    @Override
    public Optional<Folder> getFolder(Long id, User user) {
        Optional<Folder> folderOpt = folderRepository.findById(id);
        
        if (folderOpt.isPresent()) {
            Folder folder = folderOpt.get();
            // Admin users can access any folder
            if (user.isAdmin() || permissionService.hasPermission(user, folder, PermissionType.READ)) {
                return Optional.of(folder);
            } else {
                // User does not have permission to read this folder
                return Optional.empty();
            }
        }
        
        return Optional.empty();
    }

    @Override
    public List<Folder> getAllFolders() {
        // Get all root folders (folders without a parent)
        return folderRepository.findAll().stream()
                .filter(folder -> folder.getParentFolder() == null)
                .collect(Collectors.toList());
    }
    
    @Override
    public List<Folder> getFoldersByParent(Long parentId, User user) {
        Optional<Folder> parentFolder = folderRepository.findById(parentId);
        
        if (parentFolder.isPresent()) {
            Folder parent = parentFolder.get();
            
            // Check if user has read permission on parent folder
            if (permissionService.hasPermission(user, parent, PermissionType.READ)) {
                // Admin users can see all subfolders
                if (user.isAdmin()) {
                    return parent.getSubFolders();
                }
                
                // Regular users can only see subfolders where they have READ permission
                return parent.getSubFolders().stream()
                    .filter(folder -> permissionService.hasPermission(user, folder, PermissionType.READ))
                    .collect(Collectors.toList());
            }
        }
        
        return Collections.emptyList();
    }

    @Override
    public List<Folder> getRootFolders(User user) {
        // Admin users can see all root folders
        if (user.isAdmin()) {
            return folderRepository.findByParentFolderIsNull();
        }
        
        // Regular users can only see folders they have READ permission for
        return folderRepository.findByParentFolderIsNull().stream()
                .filter(folder -> permissionService.hasPermission(user, folder, PermissionType.READ))
                .collect(Collectors.toList());
    }

    @Override
    public Folder updateFolder(Folder folder, User user) {
        Optional<Folder> existingFolderOpt = folderRepository.findById(folder.getId());
        
        if (existingFolderOpt.isEmpty()) {
            throw new IllegalArgumentException("Folder not found");
        }
        
        Folder existingFolder = existingFolderOpt.get();
        
        // Check if user has permission to update this folder
        if (!permissionService.hasPermission(user, existingFolder, PermissionType.UPDATE)) {
            throw new SecurityException("User does not have UPDATE permission for this folder");
        }
        
        // Update only allowed fields
        existingFolder.setName(folder.getName());
        existingFolder.setPinned(folder.isPinned());
        
        // If parent folder is being changed, check permissions on new parent
        if (folder.getParentFolder() != null && 
            (existingFolder.getParentFolder() == null || 
             !existingFolder.getParentFolder().getId().equals(folder.getParentFolder().getId()))) {
            
            Optional<Folder> newParentOpt = folderRepository.findById(folder.getParentFolder().getId());
            
            if (newParentOpt.isEmpty()) {
                throw new IllegalArgumentException("New parent folder not found");
            }
            
            Folder newParent = newParentOpt.get();
            
            // Check if user has create permission in new parent folder
            if (!permissionService.hasPermission(user, newParent, PermissionType.CREATE)) {
                throw new SecurityException("User does not have CREATE permission in the new parent folder");
            }
            
            existingFolder.setParentFolder(newParent);
        }
        
        return folderRepository.save(existingFolder);
    }

    @Override
    @Transactional
    public boolean deleteFolder(Long id, User user) {
        Optional<Folder> folderOpt = folderRepository.findById(id);
        
        if (folderOpt.isPresent()) {
            Folder folder = folderOpt.get();
            System.out.println("Attempting to delete folder: " + folder.getName() + " (ID: " + folder.getId() + ")");
            
            // Check if user has permission to delete this folder
            if (permissionService.hasPermission(user, folder, PermissionType.DELETE)) {
                try {
                    // Get all subfolders recursively
                    List<Folder> allSubFolders = getAllSubFolders(folder);
                    System.out.println("Found " + allSubFolders.size() + " subfolders");
                    
                    // Delete access history for all subfolders
                    for (Folder subFolder : allSubFolders) {
                        System.out.println("Deleting access history for subfolder: " + subFolder.getName());
                        accessHistoryRepository.deleteByFolder(subFolder);
                        System.out.println("Deleting permissions for subfolder: " + subFolder.getName());
                        deleteAllPermissions(subFolder);
                    }
                    
                    // Delete access history for the main folder
                    System.out.println("Deleting access history for main folder");
                    accessHistoryRepository.deleteByFolder(folder);
                    
                    // Delete permissions for the main folder
                    System.out.println("Deleting permissions for main folder");
                    deleteAllPermissions(folder);
                    
                    // Delete the folder (this will cascade to subfolders and files)
                    System.out.println("Deleting folder from repository");
                    folderRepository.delete(folder);
                    System.out.println("Folder deleted successfully");
                    return true;
                } catch (Exception e) {
                    System.err.println("Error deleting folder: " + e.getMessage());
                    e.printStackTrace();
                    throw new RuntimeException("Failed to delete folder: " + e.getMessage());
                }
            } else {
                throw new SecurityException("User does not have DELETE permission for this folder");
            }
        }
        
        return false;
    }

    private List<Folder> getAllSubFolders(Folder folder) {
        List<Folder> allSubFolders = new ArrayList<>();
        if (folder.getSubFolders() != null) {
            for (Folder subFolder : folder.getSubFolders()) {
                allSubFolders.add(subFolder);
                allSubFolders.addAll(getAllSubFolders(subFolder));
            }
        }
        return allSubFolders;
    }

    private void deleteAllPermissions(Folder folder) {
        // Get all user permissions for this folder
        List<UserPermission> userPermissions = permissionService.getUserPermissionsForFolder(folder);
        for (UserPermission permission : userPermissions) {
            permissionService.removeUserPermission(permission.getUser(), folder);
        }

        // Get all entity permissions for this folder
        List<EntityPermission> entityPermissions = permissionService.getEntityPermissionsForFolder(folder);
        for (EntityPermission permission : entityPermissions) {
            permissionService.removeEntityPermission(permission.getEntity(), folder);
        }
    }

    @Override
    public List<Folder> getFolderPath(Long folderId, User user) {
        List<Folder> path = new ArrayList<>();
        Optional<Folder> currentFolderOpt = folderRepository.findById(folderId);
        
        while (currentFolderOpt.isPresent()) {
            Folder currentFolder = currentFolderOpt.get();
            
            // Check if user has read permission for this folder
            if (!permissionService.hasPermission(user, currentFolder, PermissionType.READ)) {
                break;
            }
            
            // Add folder to the beginning of the path
            path.add(0, currentFolder);
            
            // Move to parent folder
            if (currentFolder.getParentFolder() != null) {
                currentFolderOpt = Optional.of(currentFolder.getParentFolder());
            } else {
                break;
            }
        }
        
        return path;
    }

    @Override
    public boolean userCanAccessFolder(Long userId, Long folderId) {
        Optional<Folder> folderOpt = folderRepository.findById(folderId);
        if (!folderOpt.isPresent()) {
            return false;
        }
        
        // Get the user
        Optional<User> userOpt = userRepository.findById(userId);
        if (!userOpt.isPresent()) {
            return false;
        }
        
        User user = userOpt.get();
        Folder folder = folderOpt.get();
        
        // Admin users can access any folder
        if (user.isAdmin()) {
            return true;
        }
        
        // Check if user has READ permission on the folder
        return permissionService.hasPermission(user, folder, PermissionType.READ);
    }

    @Override
    public Folder moveFolder(Long folderId, Long newParentId) {
        Optional<Folder> folderOpt = folderRepository.findById(folderId);
        if (!folderOpt.isPresent()) {
            throw new ResourceNotFoundException("Folder not found with id: " + folderId);
        }
        
        Folder folder = folderOpt.get();
        
        // If new parent ID is not null, make sure it exists
        if (newParentId != null) {
            Optional<Folder> newParentOpt = folderRepository.findById(newParentId);
            if (!newParentOpt.isPresent()) {
                throw new ResourceNotFoundException("Parent folder not found with id: " + newParentId);
            }
            
            // Set the new parent
            folder.setParentFolder(newParentOpt.get());
        } else {
            // Move to root
            folder.setParentFolder(null);
        }
        
        return folderRepository.save(folder);
    }

    @Override
    public Folder togglePinned(Long folderId, boolean isPinned, User user) {
        Optional<Folder> folderOpt = folderRepository.findById(folderId);
        
        if (folderOpt.isEmpty()) {
            throw new IllegalArgumentException("Folder not found");
        }
        
        Folder folder = folderOpt.get();
        
        // Check if user has permission to update this folder
        if (!permissionService.hasPermission(user, folder, PermissionType.UPDATE)) {
            throw new SecurityException("User does not have UPDATE permission for this folder");
        }
        
        // Update pinned status
        folder.setPinned(isPinned);
        
        // Save and return updated folder
        return folderRepository.save(folder);
    }
}
