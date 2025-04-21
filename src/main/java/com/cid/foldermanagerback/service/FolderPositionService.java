package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.model.FolderPosition;

import java.util.List;

public interface FolderPositionService {
    
    /**
     * Save or update a folder position
     * 
     * @param folderId The ID of the folder
     * @param position The position value
     * @param parentId The parent folder ID (null for root folders)
     * @param userId The user ID
     * @return The saved FolderPosition
     */
    FolderPosition saveFolderPosition(Long folderId, int position, Long parentId, Long userId);
    
    /**
     * Get all folder positions for a specific parent folder and user
     * 
     * @param parentId The parent folder ID (null for root folders)
     * @param userId The user ID
     * @return A list of folder positions
     */
    List<FolderPosition> getFolderPositions(Long parentId, Long userId);
    
    /**
     * Delete a folder position
     * 
     * @param folderId The folder ID
     */
    void deleteFolderPosition(Long folderId);
    
    /**
     * Delete all folder positions for folders with a specific parent
     * 
     * @param parentId The parent folder ID
     */
    void deleteAllByParent(Long parentId);

    /**
     * Move a folder to a new parent folder
     * 
     * @param folderId The ID of the folder to move
     * @param newParentId The ID of the new parent folder
     * @param userId The ID of the user performing the move
     */
    void moveFolder(Long folderId, Long newParentId, Long userId);
} 