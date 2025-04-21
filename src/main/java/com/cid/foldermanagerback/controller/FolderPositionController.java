package com.cid.foldermanagerback.controller;

import com.cid.foldermanagerback.model.FolderPosition;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.service.FolderPositionService;
import com.cid.foldermanagerback.service.FolderService;
import com.cid.foldermanagerback.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@Tag(name = "Folder Position", description = "Folder position and organization APIs")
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
    @Operation(summary = "Update folder position", description = "Update the position of a folder in the hierarchy")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Position updated successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid input"),
        @ApiResponse(responseCode = "404", description = "Folder not found"),
        @ApiResponse(responseCode = "403", description = "Access denied")
    })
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
    @Operation(summary = "Get folder position", description = "Get the current position of a folder")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Position retrieved successfully"),
        @ApiResponse(responseCode = "404", description = "Folder not found"),
        @ApiResponse(responseCode = "403", description = "Access denied")
    })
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
    @Operation(summary = "Get root folder positions", description = "Get positions of all folders in the root level")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Positions retrieved successfully"),
        @ApiResponse(responseCode = "403", description = "Access denied")
    })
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

    @Operation(summary = "Move folder", description = "Move a folder to a new parent folder")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Folder moved successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid input"),
        @ApiResponse(responseCode = "404", description = "Folder not found"),
        @ApiResponse(responseCode = "403", description = "Access denied")
    })
    @PutMapping("/{folderId}/move")
    public ResponseEntity<?> moveFolder(
            @Parameter(description = "Folder ID") @PathVariable Long folderId,
            @Parameter(description = "New parent folder ID") @RequestParam Long newParentId) {
        User currentUser = getCurrentUser();
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("User not authenticated");
        }

        try {
            // Verify user has access to the folder
            if (!folderService.userCanAccessFolder(currentUser.getId(), folderId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body("You don't have permission to move this folder");
            }

            folderPositionService.moveFolder(folderId, newParentId, currentUser.getId());
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Error moving folder: " + e.getMessage());
        }
    }
} 