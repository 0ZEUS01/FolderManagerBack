package com.cid.foldermanagerback.controller;

import com.cid.foldermanagerback.dto.FolderDTO;
import com.cid.foldermanagerback.dto.FileDTO;
import com.cid.foldermanagerback.dto.FolderContentsDTO;
import com.cid.foldermanagerback.mapper.FolderMapper;
import com.cid.foldermanagerback.mapper.FileMapper;
import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.PermissionResult;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.repository.UserRepository;
import com.cid.foldermanagerback.service.FolderService;
import com.cid.foldermanagerback.service.FileService;
import com.cid.foldermanagerback.service.PermissionService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.Optional;
import java.util.stream.Collectors;

@Tag(name = "Folder Management", description = "Folder creation, management and organization APIs")
@RestController
@RequestMapping("/api/folders")
@CrossOrigin(origins = "http://localhost:4200", allowCredentials = "true") // Updated to allow credentials
public class FolderController {

    private final FolderService folderService;
    private final FileService fileService;
    private final UserRepository userRepository;
    private final PermissionService permissionService;
    private final FolderMapper folderMapper;
    private final FileMapper fileMapper;

    public FolderController(FolderService folderService,
                           FileService fileService,
                           UserRepository userRepository,
                           PermissionService permissionService,
                           FolderMapper folderMapper,
                           FileMapper fileMapper) {
        this.folderService = folderService;
        this.fileService = fileService;
        this.userRepository = userRepository;
        this.permissionService = permissionService;
        this.folderMapper = folderMapper;
        this.fileMapper = fileMapper;
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new SecurityException("User not found"));
    }

    @Operation(summary = "Create folder", description = "Create a new folder")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "201", description = "Folder created successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid input"),
        @ApiResponse(responseCode = "403", description = "Access denied")
    })
    @PostMapping
    public ResponseEntity<FolderDTO> createFolder(@Parameter(description = "Folder details") @RequestBody FolderDTO folderDTO) {
        User currentUser = getCurrentUser();
        
        // Convert DTO to entity
        Folder folder = folderMapper.toEntity(folderDTO);
        
        // If parent folder is specified, set it
        if (folderDTO.getParentFolderId() != null) {
            Folder parentFolder = new Folder();
            parentFolder.setId(folderDTO.getParentFolderId());
            folder.setParentFolder(parentFolder);
        }
        
        // Create folder
        Folder createdFolder = folderService.createFolder(folder, currentUser);
        
        // Get permissions for response
        PermissionResult permissions = permissionService.getUserPermissions(currentUser, createdFolder);
        
        // Convert back to DTO
        FolderDTO responseDTO = folderMapper.toDTO(createdFolder, permissions);
        
        return ResponseEntity.ok(responseDTO);
    }

    @Operation(summary = "Get folder by ID", description = "Retrieve a folder and its contents by ID")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Folder found"),
        @ApiResponse(responseCode = "404", description = "Folder not found"),
        @ApiResponse(responseCode = "403", description = "Access denied")
    })
    @GetMapping("/{id}")
    public ResponseEntity<FolderDTO> getFolder(@Parameter(description = "Folder ID") @PathVariable Long id) {
        User currentUser = getCurrentUser();
        
        return folderService.getFolder(id, currentUser)
                .map(folder -> {
                    // Get permissions for response
                    PermissionResult permissions = permissionService.getUserPermissions(currentUser, folder);
                    
                    // Convert to DTO
                    FolderDTO folderDTO = folderMapper.toDTO(folder, permissions);
                    
                    return ResponseEntity.ok(folderDTO);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/root")
    public ResponseEntity<List<FolderDTO>> getRootFolders() {
        User currentUser = getCurrentUser();
        
        List<FolderDTO> folderDTOs = folderService.getRootFolders(currentUser).stream()
                .map(folder -> {
                    PermissionResult permissions = permissionService.getUserPermissions(currentUser, folder);
                    return folderMapper.toDTO(folder, permissions);
                })
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(folderDTOs);
    }

    @GetMapping("/parent/{parentId}")
    public ResponseEntity<List<FolderDTO>> getFoldersByParent(@PathVariable Long parentId) {
        User currentUser = getCurrentUser();
        
        List<FolderDTO> folderDTOs = folderService.getFoldersByParent(parentId, currentUser).stream()
                .map(folder -> {
                    PermissionResult permissions = permissionService.getUserPermissions(currentUser, folder);
                    return folderMapper.toDTO(folder, permissions);
                })
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(folderDTOs);
    }

    @Operation(summary = "Update folder", description = "Update folder details")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Folder updated successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid input"),
        @ApiResponse(responseCode = "404", description = "Folder not found"),
        @ApiResponse(responseCode = "403", description = "Access denied")
    })
    @PutMapping("/{id}")
    public ResponseEntity<FolderDTO> updateFolder(
            @Parameter(description = "Folder ID") @PathVariable Long id,
            @Parameter(description = "Updated folder details") @RequestBody FolderDTO folderDTO) {
        User currentUser = getCurrentUser();
        
        // Set ID from path
        folderDTO.setId(id);
        
        // Convert DTO to entity
        Folder folder = folderMapper.toEntity(folderDTO);
        
        // If parent folder is specified, set it
        if (folderDTO.getParentFolderId() != null) {
            Folder parentFolder = new Folder();
            parentFolder.setId(folderDTO.getParentFolderId());
            folder.setParentFolder(parentFolder);
        }
        
        // Update folder
        Folder updatedFolder = folderService.updateFolder(folder, currentUser);
        
        // Get permissions for response
        PermissionResult permissions = permissionService.getUserPermissions(currentUser, updatedFolder);
        
        // Convert back to DTO
        FolderDTO responseDTO = folderMapper.toDTO(updatedFolder, permissions);
        
        return ResponseEntity.ok(responseDTO);
    }

    @Operation(summary = "Delete folder", description = "Delete a folder by ID")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Folder deleted successfully"),
        @ApiResponse(responseCode = "404", description = "Folder not found"),
        @ApiResponse(responseCode = "403", description = "Access denied")
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteFolder(@Parameter(description = "Folder ID") @PathVariable Long id) {
        User currentUser = getCurrentUser();
        
        boolean deleted = folderService.deleteFolder(id, currentUser);
        
        return deleted ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build();
    }

    @Operation(summary = "Get folder contents", description = "Get all files and subfolders in a folder")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Contents retrieved successfully"),
        @ApiResponse(responseCode = "404", description = "Folder not found"),
        @ApiResponse(responseCode = "403", description = "Access denied")
    })
    @GetMapping("/{id}/contents")
    public ResponseEntity<FolderContentsDTO> getFolderContents(@Parameter(description = "Folder ID") @PathVariable Long id) {
        User currentUser = getCurrentUser();
        
        Optional<Folder> folderOpt = folderService.getFolder(id, currentUser);
        if (folderOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        Folder folder = folderOpt.get();
        
        // Get folder permissions
        PermissionResult folderPermissions = permissionService.getUserPermissions(currentUser, folder);
        
        // Get subfolders
        List<FolderDTO> subfolders = folderService.getFoldersByParent(id, currentUser).stream()
                .map(subfolder -> {
                    PermissionResult permissions = permissionService.getUserPermissions(currentUser, subfolder);
                    return folderMapper.toDTO(subfolder, permissions);
                })
                .collect(Collectors.toList());
        
        // Get files with folder permissions
        List<FileDTO> files = fileService.getFilesByFolder(id, currentUser).stream()
                .map(file -> fileMapper.toDTO(file, folderPermissions))
                .collect(Collectors.toList());
        
        FolderContentsDTO contents = new FolderContentsDTO(subfolders, files);
        return ResponseEntity.ok(contents);
    }

    @GetMapping("/{id}/path")
    public ResponseEntity<List<FolderDTO>> getFolderPath(@PathVariable Long id) {
        User currentUser = getCurrentUser();
        
        List<FolderDTO> path = folderService.getFolderPath(id, currentUser).stream()
                .map(folder -> {
                    PermissionResult permissions = permissionService.getUserPermissions(currentUser, folder);
                    return folderMapper.toDTO(folder, permissions);
                })
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(path);
    }

    /**
     * Move a folder to a new parent
     */
    @PostMapping("/{id}/move")
    public ResponseEntity<?> moveFolder(@PathVariable Long id, @RequestBody Map<String, Object> request) {
        User currentUser = getCurrentUser();
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User not authenticated");
        }
        
        Optional<Folder> folderOpt = folderService.getFolder(id, currentUser);
        if (!folderOpt.isPresent()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Folder not found");
        }
        
        Folder folder = folderOpt.get();
        
        // Check if user has permission to update the folder
        PermissionResult permissions = permissionService.getUserPermissions(currentUser, folder);
        if (!permissions.isCanUpdate() && !currentUser.isAdmin()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("You don't have permission to move this folder");
        }
        
        // Get new parent ID (null for root)
        Long newParentId = null;
        if (request.containsKey("parentId") && request.get("parentId") != null) {
            newParentId = Long.valueOf(request.get("parentId").toString());
            
            // Check if user has permission to create in the new parent folder
            if (newParentId != null) {
                Optional<Folder> newParentOpt = folderService.getFolder(newParentId, currentUser);
                if (!newParentOpt.isPresent()) {
                    return ResponseEntity.status(HttpStatus.NOT_FOUND).body("New parent folder not found");
                }
                
                PermissionResult newParentPermissions = permissionService.getUserPermissions(currentUser, newParentOpt.get());
                if (!newParentPermissions.isCanCreate() && !currentUser.isAdmin()) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN).body("You don't have permission to create in the new parent folder");
                }
            }
        }
        
        try {
            // Move the folder
            Folder movedFolder = folderService.moveFolder(id, newParentId);
            return ResponseEntity.ok(movedFolder);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Error moving folder: " + e.getMessage());
        }
    }

    /**
     * Toggle the pinned status of a folder
     */
    @PostMapping("/{id}/pin")
    public ResponseEntity<FolderDTO> togglePinned(@PathVariable Long id, @RequestBody Map<String, Boolean> request) {
        User currentUser = getCurrentUser();
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        
        // Get the pinned status from the request
        Boolean isPinned = request.get("pinned");
        if (isPinned == null) {
            return ResponseEntity.badRequest().build();
        }
        
        try {
            // Toggle pinned status
            Folder updatedFolder = folderService.togglePinned(id, isPinned, currentUser);
            
            // Get permissions for response
            PermissionResult permissions = permissionService.getUserPermissions(currentUser, updatedFolder);
            
            // Convert back to DTO
            FolderDTO responseDTO = folderMapper.toDTO(updatedFolder, permissions);
            
            return ResponseEntity.ok(responseDTO);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
}
