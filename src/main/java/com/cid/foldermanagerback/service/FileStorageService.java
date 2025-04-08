package com.cid.foldermanagerback.service;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.List;
import com.cid.foldermanagerback.model.File;

/**
 * Service interface for file storage operations
 */
public interface FileStorageService {
    
    /**
     * Store a file in the file system
     * @param file The multipart file to store
     * @param folderId The folder ID to store the file in (or null for root)
     * @param fileId The ID of the file in the database
     * @return The file path where the file was stored
     */
    String storeFile(MultipartFile file, Long folderId, Long fileId);
    
    /**
     * Load a file as a byte array
     * @param filePath The path to the file
     * @return The file content as a byte array
     */
    byte[] loadFileAsResource(String filePath);
    
    /**
     * Get a file as a resource
     * @param filePath The path to the file
     * @return The file as a resource
     */
    Resource getFileAsResource(String filePath);
    
    /**
     * Delete a file
     * @param filePath The path to the file
     * @return True if the file was deleted, false otherwise
     */
    boolean deleteFile(String filePath);
    
    /**
     * Create a zip file from a list of files
     * @param files The list of files to zip
     * @param zipBaseName The base name for the zip file
     * @return The zip file as a resource
     * @throws IOException If an error occurs during zip creation
     */
    Resource createZipFromFiles(List<File> files, String zipBaseName) throws IOException;
}
