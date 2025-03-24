package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.User;

import java.util.List;
import java.util.Optional;

public interface FolderService {
    Folder createFolder(Folder folder, User user);
    Optional<Folder> getFolder(Long id, User user);
    List<Folder> getAllFolders();
    List<Folder> getFoldersByParent(Long parentId, User user);
    List<Folder> getRootFolders(User user);
    Folder updateFolder(Folder folder, User user);
    boolean deleteFolder(Long id, User user);
    List<Folder> getFolderPath(Long folderId, User user);

    /**
     * Check if a user can access a folder
     * 
     * @param userId The user ID
     * @param folderId The folder ID
     * @return true if the user can access the folder, false otherwise
     */
    boolean userCanAccessFolder(Long userId, Long folderId);
    
    /**
     * Move a folder to a new parent
     * 
     * @param folderId The folder ID to move
     * @param newParentId The new parent folder ID (null for root)
     * @return The updated folder
     */
    Folder moveFolder(Long folderId, Long newParentId);
    
    /**
     * Toggle the pinned status of a folder
     * 
     * @param folderId The folder ID to toggle
     * @param isPinned Whether the folder should be pinned or not
     * @param user The user performing the action
     * @return The updated folder
     */
    Folder togglePinned(Long folderId, boolean isPinned, User user);
}
