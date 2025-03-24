package com.cid.foldermanagerback.controller;

import com.cid.foldermanagerback.model.FolderPosition;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.service.FolderPositionService;
import com.cid.foldermanagerback.service.FolderService;
import com.cid.foldermanagerback.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/positions")
public class FolderPositionController {

    private final FolderPositionService folderPositionService;
    private final FolderService folderService;
    private final UserService userService;

    @Autowired
    public FolderPositionController(FolderPositionService folderPositionService, 
                                  FolderService folderService, 
                                  UserService userService) {
        this.folderPositionService = folderPositionService;
        this.folderService = folderService;
        this.userService = userService;
    }

    /**
     * Get the current authenticated user
     */
    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        return userService.getUserByUsername(username).orElse(null);
    }

    /**
     * Save folder position
     */
    @PostMapping
    public ResponseEntity<?> saveFolderPosition(@RequestBody Map<String, Object> request) {
        User currentUser = getCurrentUser();
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User not authenticated");
        }

        try {
            Long folderId = Long.valueOf(request.get("folderId").toString());
            int position = Integer.parseInt(request.get("position").toString());
            Long parentId = request.get("parentId") != null ? Long.valueOf(request.get("parentId").toString()) : null;

            // Verify user has access to the folder
            if (!folderService.userCanAccessFolder(currentUser.getId(), folderId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body("You don't have permission to modify this folder");
            }

            // Save the position
            folderPositionService.saveFolderPosition(folderId, position, parentId, currentUser.getId());
            
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Error saving folder position: " + e.getMessage());
        }
    }

    /**
     * Get folder positions for a specific parent folder
     */
    @GetMapping("/{parentId}")
    public ResponseEntity<?> getFolderPositions(@PathVariable Long parentId) {
        User currentUser = getCurrentUser();
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User not authenticated");
        }

        try {
            // Verify user has access to the parent folder
            if (parentId != null && !folderService.userCanAccessFolder(currentUser.getId(), parentId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body("You don't have permission to view this folder");
            }

            List<FolderPosition> positions = folderPositionService.getFolderPositions(parentId, currentUser.getId());
            return ResponseEntity.ok(positions);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Error retrieving folder positions: " + e.getMessage());
        }
    }

    /**
     * Get root folder positions
     */
    @GetMapping("/root")
    public ResponseEntity<?> getRootFolderPositions() {
        User currentUser = getCurrentUser();
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User not authenticated");
        }

        try {
            List<FolderPosition> positions = folderPositionService.getFolderPositions(null, currentUser.getId());
            return ResponseEntity.ok(positions);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("Error retrieving folder positions: " + e.getMessage());
        }
    }
} 