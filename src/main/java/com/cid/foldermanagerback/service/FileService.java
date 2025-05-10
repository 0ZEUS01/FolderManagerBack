package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.dto.FilePreviewDTO;
import com.cid.foldermanagerback.dto.ShapefileMetadataDTO;
import com.cid.foldermanagerback.model.File;
import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.User;
import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;
import java.util.Optional;

public interface FileService {
    /**
     * Upload a file to a specific folder
     * 
     * @param file The multipart file to upload
     * @param folder The folder to upload to
     * @param user The user performing the operation
     * @param newName Optional new name for the file
     * @return The created file entity
     */
    File uploadFile(MultipartFile file, Folder folder, User user, String newName);
    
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
     * Get file with permission check
     * 
     * @param id The file ID
     * @param user The user performing the operation
     * @return Optional with the file if found and user has permission, empty otherwise
     */
    Optional<File> getFileWithPermissionCheck(Long id, User user);
    
    /**
     * Get all files in a folder
     * 
     * @param folderId The folder ID
     * @param user The user performing the operation
     * @return List of files in the folder
     */
    List<File> getFilesByFolder(Long folderId, User user);

    /**
     * Get all root files accessible to the user
     * 
     * @param user The user performing the operation
     * @return List of root files
     */
    List<File> getRootFiles(User user);
    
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
    Optional<File> updateFile(Long id, String name, User user);
    
    /**
     * Get file preview metadata for displaying in the UI
     * 
     * @param id The file ID
     * @param user The user performing the operation
     * @return File preview metadata
     */
    FilePreviewDTO getFilePreview(Long id, User user);
    
    /**
     * Get file content as a resource for streaming
     * 
     * @param id The file ID
     * @param user The user performing the operation
     * @return The file resource
     */
    Resource getFileContent(Long id, User user);
    
    /**
     * Get GeoJSON data from a shapefile
     * 
     * @param id The file ID
     * @param user The user performing the operation
     * @return GeoJSON data as a map
     */
    Map<String, Object> getGeoJsonData(Long id, User user);
    
    /**
     * Get shapefile metadata
     * 
     * @param id The file ID
     * @param user The user performing the operation
     * @return Shapefile metadata
     */
    ShapefileMetadataDTO getShapefileMetadata(Long id, User user);
    
    /**
     * Get attribute data from a shapefile
     * 
     * @param id The file ID
     * @param user The user performing the operation
     * @return List of attribute data maps
     */
    List<Map<String, Object>> getShapefileAttributes(Long id, User user);
    
    /**
     * Get bounding box of a shapefile
     * 
     * @param id The file ID
     * @param user The user performing the operation
     * @return Bounding box coordinates
     */
    Map<String, Double> getShapefileBounds(Long id, User user);

    /**
     * Check if a file is part of a shapefile group (has .shp, .shx, .dbf, .prj, or .cpg extension)
     * 
     * @param file The file to check
     * @return true if the file is a shapefile component
     */
    boolean isShapefileComponent(File file);
    
    /**
     * Get the base name of a shapefile (without extension)
     * 
     * @param filename The filename to extract base name from
     * @return The base name without extension
     */
    String getShapefileBaseName(String filename);
    
    /**
     * Get all related shapefile components as a zip resource for download
     * 
     * @param file One of the shapefile components
     * @param user The user performing the operation
     * @return Resource containing a zip of all related components
     */
    Resource getShapefileComponentsAsZip(File file, User user);

    /**
     * Get the file as a resource directly from storage
     * 
     * @param filePath The file path to get
     * @return Resource pointing to the file
     */
    Resource getFileAsResource(String filePath);

    /**
     * Find a shapefile component by base name in the same folder
     * 
     * @param file The file to find related components for
     * @param extension The specific extension to find (e.g. "shp")
     * @param user The user performing the operation
     * @return Optional containing the matching file if found
     */
    Optional<File> findShapefileComponentByExtension(File file, String extension, User user);

    /**
     * Check if a file with the given name already exists in the specified folder
     * 
     * @param fileName The file name to check
     * @param folderId The folder ID to check in (null for root)
     * @param user The user performing the operation
     * @return true if a file with the same name exists, false otherwise
     */
    boolean fileExistsInFolder(String fileName, Long folderId, User user);
}
