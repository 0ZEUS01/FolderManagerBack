package com.cid.foldermanagerback.controller;

import com.cid.foldermanagerback.dto.PermissionDTO;
import com.cid.foldermanagerback.model.*;
import com.cid.foldermanagerback.service.FolderService;
import com.cid.foldermanagerback.service.PermissionService;
import com.cid.foldermanagerback.service.UserService;
import com.cid.foldermanagerback.repository.EntityRepository;
import com.cid.foldermanagerback.exception.SecurityException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Tag(name = "Permission Management", description = "User permissions and access control APIs")
@RestController
@RequestMapping("/api/permissions")
@CrossOrigin(origins = "http://localhost:4200", allowCredentials = "true") // Updated to allow credentials
public class PermissionController {

    private final PermissionService permissionService;
    private final FolderService folderService;
    private final UserService userService;
    private final EntityRepository entityRepository;

    public PermissionController(PermissionService permissionService,
                               FolderService folderService,
                               UserService userService,
                               EntityRepository entityRepository) {
        this.permissionService = permissionService;
        this.folderService = folderService;
        this.userService = userService;
        this.entityRepository = entityRepository;
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        return userService.getUserByUsername(username)
                .orElseThrow(() -> new SecurityException("User not found"));
    }

    @Operation(summary = "Get folder permissions", description = "Get all permissions for a specific folder")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Permissions retrieved successfully"),
        @ApiResponse(responseCode = "404", description = "Folder not found"),
        @ApiResponse(responseCode = "403", description = "Access denied")
    })
    @GetMapping("/folder/{folderId}")
    public ResponseEntity<?> getFolderPermissions(@Parameter(description = "Folder ID") @PathVariable Long folderId) {
        User currentUser = getCurrentUser();
        Optional<Folder> folderOpt = folderService.getFolder(folderId, currentUser);
        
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

    @Operation(summary = "Update folder permissions", description = "Update permissions for a specific folder")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Permissions updated successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid input"),
        @ApiResponse(responseCode = "404", description = "Folder not found"),
        @ApiResponse(responseCode = "403", description = "Access denied")
    })
    @PutMapping("/folder/{folderId}")
    public ResponseEntity<?> updateFolderPermissions(
            @Parameter(description = "Folder ID") @PathVariable Long folderId,
            @Parameter(description = "Updated permissions") @RequestBody PermissionDTO permissionDTO) {
        // ... existing code ...
        return null; // Placeholder return, actual implementation needed
    }

    @PostMapping("/folder/{folderId}/user/{userId}")
    public ResponseEntity<?> setUserPermission(
            @PathVariable Long folderId,
            @PathVariable Long userId,
            @RequestBody Map<String, Boolean> permissions) {
        
        User currentUser = getCurrentUser();
        
        // Only admin can set permissions
        if (!currentUser.isAdmin()) {
            return ResponseEntity.status(403).build();
        }
        
        // Get the folder
        Optional<Folder> folderOpt = folderService.getFolder(folderId, currentUser);
        if (folderOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        // Get the target user
        Optional<User> targetUserOpt = userService.getUserById(userId);
        if (targetUserOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        Folder folder = folderOpt.get();
        User targetUser = targetUserOpt.get();
        
        // Extract permissions from request
        boolean canCreate = permissions.getOrDefault("canCreate", false);
        boolean canRead = permissions.getOrDefault("canRead", true); // Read is minimum permission
        boolean canUpdate = permissions.getOrDefault("canUpdate", false);
        boolean canDelete = permissions.getOrDefault("canDelete", false);
        
        // Set the permissions
        UserPermission userPermission = permissionService.setUserPermission(
            targetUser, folder, canCreate, canRead, canUpdate, canDelete);
        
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
        
        Optional<Folder> folderOpt = folderService.getFolder(folderId, currentUser);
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
        
        Optional<Folder> folderOpt = folderService.getFolder(folderId, currentUser);
        Optional<User> userOpt = userService.getUserById(userId);
        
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
        
        Optional<Folder> folderOpt = folderService.getFolder(folderId, currentUser);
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
