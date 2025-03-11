package com.cid.foldermanagerback.controller;

import com.cid.foldermanagerback.model.*;
import com.cid.foldermanagerback.repository.EntityRepository;
import com.cid.foldermanagerback.repository.FolderRepository;
import com.cid.foldermanagerback.repository.UserRepository;
import com.cid.foldermanagerback.service.PermissionService;
import com.cid.foldermanagerback.exception.SecurityException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/permissions")
@CrossOrigin(origins = "*") // For development - restrict in production
public class PermissionController {

    private final PermissionService permissionService;
    private final UserRepository userRepository;
    private final EntityRepository entityRepository;
    private final FolderRepository folderRepository;

    public PermissionController(PermissionService permissionService,
                                UserRepository userRepository,
                                EntityRepository entityRepository,
                                FolderRepository folderRepository) {
        this.permissionService = permissionService;
        this.userRepository = userRepository;
        this.entityRepository = entityRepository;
        this.folderRepository = folderRepository;
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new SecurityException("User not found"));
    }

    @GetMapping("/folder/{folderId}")
    public ResponseEntity<?> getFolderPermissions(@PathVariable Long folderId) {
        User currentUser = getCurrentUser();
        Optional<Folder> folderOpt = folderRepository.findById(folderId);
        
        if (folderOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        Folder folder = folderOpt.get();
        
        // Check if the user has permission to view permissions
        PermissionResult permissions = permissionService.getUserPermissions(currentUser, folder);
        if (!permissions.isCanRead()) {
            return ResponseEntity.status(403).body("Permission denied");
        }
        
        // Get user permissions for this folder
        List<Map<String, Object>> userPermissions = permissionService.getUserPermissionsForFolder(folder).stream()
                .map(perm -> {
                    Map<String, Object> permMap = new HashMap<>();
                    permMap.put("userId", perm.getUser().getId());
                    permMap.put("username", perm.getUser().getUsername());
                    permMap.put("canCreate", perm.isCanCreate());
                    permMap.put("canRead", perm.isCanRead());
                    permMap.put("canUpdate", perm.isCanUpdate());
                    permMap.put("canDelete", perm.isCanDelete());
                    return permMap;
                })
                .collect(Collectors.toList());
                
        // Get entity permissions for this folder
        List<Map<String, Object>> entityPermissions = permissionService.getEntityPermissionsForFolder(folder).stream()
                .map(perm -> {
                    Map<String, Object> permMap = new HashMap<>();
                    permMap.put("entityId", perm.getEntity().getId());
                    permMap.put("entityName", perm.getEntity().getName());
                    permMap.put("canCreate", perm.isCanCreate());
                    permMap.put("canRead", perm.isCanRead());
                    permMap.put("canUpdate", perm.isCanUpdate());
                    permMap.put("canDelete", perm.isCanDelete());
                    return permMap;
                })
                .collect(Collectors.toList());
                
        Map<String, Object> response = new HashMap<>();
        response.put("userPermissions", userPermissions);
        response.put("entityPermissions", entityPermissions);
        
        return ResponseEntity.ok(response);
    }

    @PostMapping("/user")
    public ResponseEntity<?> setUserPermission(@RequestBody Map<String, Object> request) {
        User currentUser = getCurrentUser();
        
        Long folderId = Long.valueOf(request.get("folderId").toString());
        Long userId = Long.valueOf(request.get("userId").toString());
        boolean canCreate = (Boolean) request.get("canCreate");
        boolean canRead = (Boolean) request.get("canRead");
        boolean canUpdate = (Boolean) request.get("canUpdate");
        boolean canDelete = (Boolean) request.get("canDelete");
        
        Optional<Folder> folderOpt = folderRepository.findById(folderId);
        Optional<User> userOpt = userRepository.findById(userId);
        
        if (folderOpt.isEmpty() || userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        Folder folder = folderOpt.get();
        User targetUser = userOpt.get();
        
        // Check if the current user has admin permission on the folder
        if (!permissionService.hasPermission(currentUser, folder, PermissionType.UPDATE)) {
            return ResponseEntity.status(403).body("Permission denied");
        }
        
        // Set the permission
        permissionService.setUserPermission(targetUser, folder, canCreate, canRead, canUpdate, canDelete);
        
        return ResponseEntity.ok().build();
    }

    @PostMapping("/entity")
    public ResponseEntity<?> setEntityPermission(@RequestBody Map<String, Object> request) {
        User currentUser = getCurrentUser();
        
        Long folderId = Long.valueOf(request.get("folderId").toString());
        Long entityId = Long.valueOf(request.get("entityId").toString());
        boolean canCreate = (Boolean) request.get("canCreate");
        boolean canRead = (Boolean) request.get("canRead");
        boolean canUpdate = (Boolean) request.get("canUpdate");
        boolean canDelete = (Boolean) request.get("canDelete");
        
        Optional<Folder> folderOpt = folderRepository.findById(folderId);
        Optional<Entity> entityOpt = entityRepository.findById(entityId);
        
        if (folderOpt.isEmpty() || entityOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        Folder folder = folderOpt.get();
        Entity entity = entityOpt.get();
        
        // Check if the current user has admin permission on the folder
        if (!permissionService.hasPermission(currentUser, folder, PermissionType.UPDATE)) {
            return ResponseEntity.status(403).body("Permission denied");
        }
        
        // Set the permission
        permissionService.setEntityPermission(entity, folder, canCreate, canRead, canUpdate, canDelete);
        
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/user")
    public ResponseEntity<?> removeUserPermission(@RequestParam Long folderId, @RequestParam Long userId) {
        User currentUser = getCurrentUser();
        
        Optional<Folder> folderOpt = folderRepository.findById(folderId);
        Optional<User> userOpt = userRepository.findById(userId);
        
        if (folderOpt.isEmpty() || userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        Folder folder = folderOpt.get();
        User targetUser = userOpt.get();
        
        // Check if the current user has admin permission on the folder
        if (!permissionService.hasPermission(currentUser, folder, PermissionType.UPDATE)) {
            return ResponseEntity.status(403).body("Permission denied");
        }
        
        // Remove the permission
        permissionService.removeUserPermission(targetUser, folder);
        
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/entity")
    public ResponseEntity<?> removeEntityPermission(@RequestParam Long folderId, @RequestParam Long entityId) {
        User currentUser = getCurrentUser();
        
        Optional<Folder> folderOpt = folderRepository.findById(folderId);
        Optional<Entity> entityOpt = entityRepository.findById(entityId);
        
        if (folderOpt.isEmpty() || entityOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        Folder folder = folderOpt.get();
        Entity entity = entityOpt.get();
        
        // Check if the current user has admin permission on the folder
        if (!permissionService.hasPermission(currentUser, folder, PermissionType.UPDATE)) {
            return ResponseEntity.status(403).body("Permission denied");
        }
        
        // Remove the permission
        permissionService.removeEntityPermission(entity, folder);
        
        return ResponseEntity.ok().build();
    }
}
