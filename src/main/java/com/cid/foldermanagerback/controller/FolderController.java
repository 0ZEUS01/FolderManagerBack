package com.cid.foldermanagerback.controller;

import com.cid.foldermanagerback.dto.FolderDTO;
import com.cid.foldermanagerback.mapper.FolderMapper;
import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.PermissionResult;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.repository.UserRepository;
import com.cid.foldermanagerback.service.FolderService;
import com.cid.foldermanagerback.service.PermissionService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/folders")
@CrossOrigin(origins = "*") // For development - restrict in production
public class FolderController {

    private final FolderService folderService;
    private final UserRepository userRepository;
    private final PermissionService permissionService;
    private final FolderMapper folderMapper;

    public FolderController(FolderService folderService, 
                           UserRepository userRepository,
                           PermissionService permissionService,
                           FolderMapper folderMapper) {
        this.folderService = folderService;
        this.userRepository = userRepository;
        this.permissionService = permissionService;
        this.folderMapper = folderMapper;
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new SecurityException("User not found"));
    }

    @PostMapping
    public ResponseEntity<FolderDTO> createFolder(@RequestBody FolderDTO folderDTO) {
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

    @GetMapping("/{id}")
    public ResponseEntity<FolderDTO> getFolder(@PathVariable Long id) {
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

    @GetMapping
    public ResponseEntity<List<FolderDTO>> getAllFolders() {
        User currentUser = getCurrentUser();
        
        List<FolderDTO> folderDTOs = folderService.getAllFolders().stream()
                .filter(folder -> permissionService.hasPermission(currentUser, folder, PermissionType.READ))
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

    @PutMapping("/{id}")
    public ResponseEntity<FolderDTO> updateFolder(@PathVariable Long id, @RequestBody FolderDTO folderDTO) {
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

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteFolder(@PathVariable Long id) {
        User currentUser = getCurrentUser();
        
        boolean deleted = folderService.deleteFolder(id, currentUser);
        
        return deleted ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build();
    }
}
