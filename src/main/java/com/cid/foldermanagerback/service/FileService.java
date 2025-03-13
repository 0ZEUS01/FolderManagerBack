package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.model.File;
import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.User;
import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface FileService {
    /**
     * Upload a file to a specific folder
     * 
     * @param file The multipart file to upload
     * @param folder The folder to upload to
     * @param user The user performing the operation
     * @return The created file entity
     */
    File uploadFile(MultipartFile file, Folder folder, User user);
    
    /**
     * Get a file resource for download
     * 
     * @param id The file ID
     * @param user The user performing the operation
     * @return The file resource
     */
    Resource getFile(Long id, User user);
    
    /**
     * Get file metadata without the actual file content
     * 
     * @param id The file ID
     * @param user The user performing the operation
     * @return The file metadata
     */
    File getFileMetadata(Long id, User user);
    
    /**
     * Get all files in a folder
     * 
     * @param folderId The folder ID
     * @param user The user performing the operation
     * @return List of files in the folder
     */
    List<File> getFilesByFolder(Long folderId, User user);
    
    /**
     * Delete a file
     * 
     * @param id The file ID
     * @param user The user performing the operation
     * @return true if deleted successfully
     */
    boolean deleteFile(Long id, User user);

    /**
     * Update a file's metadata
     * 
     * @param id The file ID
     * @param name The new file name
     * @param user The user performing the operation
     * @return The updated file
     */
    File updateFile(Long id, String name, User user);
}
