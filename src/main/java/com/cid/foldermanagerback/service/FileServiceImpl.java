package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.dto.FilePreviewDTO;
import com.cid.foldermanagerback.dto.ShapefileMetadataDTO;
import com.cid.foldermanagerback.model.File;
import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.PermissionType;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.repository.FileRepository;
import com.cid.foldermanagerback.repository.FolderRepository;
import com.cid.foldermanagerback.repository.AccessHistoryRepository;
import com.cid.foldermanagerback.exception.SecurityException;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.nio.file.Path;
import java.nio.file.Paths;
import java.io.IOException;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.Collections;
import java.util.Set;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Map;
import java.util.HashMap;
import java.util.ArrayList;

@Service
public class FileServiceImpl implements FileService {

    private final FileRepository fileRepository;
    private final FolderRepository folderRepository;
    private final FileStorageService fileStorageService;
    private final PermissionService permissionService;
    private final AccessHistoryRepository accessHistoryRepository;
    private static final Set<String> IMAGE_MIMETYPES = new HashSet<>(Arrays.asList(
        "image/png", "image/jpeg", "image/jpg", "image/gif", "image/bmp", "image/svg+xml"
    ));
    private static final Set<String> DOCUMENT_MIMETYPES = new HashSet<>(Arrays.asList(
        "application/pdf", "text/plain", "text/markdown"
    ));
    private static final Set<String> GEO_MIMETYPES = new HashSet<>(Arrays.asList(
        "application/x-shapefile", "application/octet-stream"
    ));
    private static final Set<String> GEO_EXTENSIONS = new HashSet<>(Arrays.asList(
        "shp", "kml", "geojson"
    ));

    public FileServiceImpl(FileRepository fileRepository, 
                           FolderRepository folderRepository,
                           FileStorageService fileStorageService,
                           PermissionService permissionService,
                           AccessHistoryRepository accessHistoryRepository) {
        this.fileRepository = fileRepository;
        this.folderRepository = folderRepository;
        this.fileStorageService = fileStorageService;
        this.permissionService = permissionService;
        this.accessHistoryRepository = accessHistoryRepository;
    }

    @Override
    public File uploadFile(MultipartFile multipartFile, Folder folder, User user) {
        Folder parentFolder = null;
        
        // If folder is specified, verify it exists and check permissions
        if (folder != null) {
            Optional<Folder> folderOpt = folderRepository.findById(folder.getId());
            
            if (folderOpt.isEmpty()) {
                throw new IllegalArgumentException("Folder not found");
            }
            
            parentFolder = folderOpt.get();
            
            // Check if user has permission to create file in this folder
            if (!permissionService.hasPermission(user, parentFolder, PermissionType.CREATE)) {
                throw new SecurityException("You don't have permission to upload files to this folder");
            }
        }
        
        // Store the physical file
        String filePath = fileStorageService.storeFile(multipartFile, folder != null ? folder.getId() : null);
        
        // Create the file database record
        File file = new File();
        file.setName(multipartFile.getOriginalFilename());
        file.setParentFolder(parentFolder); // Will be null for root files
        file.setPath(filePath);
        file.setSize(multipartFile.getSize()); // Set the file size
        
        // Try to determine content type
        try {
            file.setContentType(multipartFile.getContentType());
        } catch (Exception e) {
            file.setContentType("application/octet-stream"); // Default content type
        }
        
        // Save the file first
        File savedFile = fileRepository.save(file);
        
        // Grant full permissions to the user who uploaded the file
        permissionService.setUserPermission(user, parentFolder, true, true, true, true);
        
        return savedFile;
    }

    @Override
    public Resource getFile(Long id, User user) {
        File file = getFileMetadata(id, user);
        
        // Return the physical file as a resource
        return fileStorageService.getFileAsResource(file.getPath());
    }

    @Override
    public File getFileMetadata(Long id, User user) {
        // Find the file
        File file = fileRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("File not found"));
        
        // Admin users can access any file
        if (user.isAdmin()) {
            return file;
        }
        
        // Check folder permissions for regular users
        if (!permissionService.hasPermission(user, file.getParentFolder(), PermissionType.READ)) {
            throw new SecurityException("You don't have permission to access this file");
        }
        
        return file;
    }

    @Override
    public List<File> getFilesByFolder(Long folderId, User user) {
        if (folderId == null) {
            // Return files without a parent folder
            return fileRepository.findByParentFolderIsNull();
        }
        
        Optional<Folder> folderOpt = folderRepository.findById(folderId);
        
        if (folderOpt.isEmpty()) {
            return Collections.emptyList();
        }
        
        Folder folder = folderOpt.get();
        
        // Admin users can see all files
        if (user.isAdmin()) {
            return fileRepository.findByParentFolder(folder);
        }
        
        // Check if user has read permission in the folder
        if (!permissionService.hasPermission(user, folder, PermissionType.READ)) {
            return Collections.emptyList();
        }
        
        // Return all files in this folder
        return fileRepository.findByParentFolder(folder);
    }

    @Override
    @Transactional
    public boolean deleteFile(Long id, User user) {
        System.out.println("Attempting to delete file with ID: " + id);
        
        Optional<File> fileOpt = fileRepository.findById(id);
        
        if (fileOpt.isEmpty()) {
            System.out.println("File not found with ID: " + id);
            return false;
        }
        
        File file = fileOpt.get();
        System.out.println("Found file: " + file.getName() + " with path: " + file.getPath());
        
        // Check folder permissions first
        if (!permissionService.hasPermission(user, file.getParentFolder(), PermissionType.DELETE)) {
            System.out.println("User does not have delete permission");
            throw new SecurityException("You don't have permission to delete this file");
        }
        
        try {
            deleteFileInternal(file);
            return true;
        } catch (Exception e) {
            System.err.println("Error during file deletion: " + e.getMessage());
            e.printStackTrace();
            return false;
        }
    }

    private void deleteFileInternal(File file) {
            // Delete access history records first
            System.out.println("Deleting access history records");
            accessHistoryRepository.deleteByFile(file);
            
            // Try to delete the physical file if it exists
            System.out.println("Attempting to delete physical file at: " + file.getPath());
            boolean physicalFileDeleted = fileStorageService.deleteFile(file.getPath());
            
            if (!physicalFileDeleted) {
                System.out.println("Physical file not found or could not be deleted, proceeding with database cleanup");
            } else {
                System.out.println("Physical file deleted successfully");
            }
            
            // Delete the database record regardless of physical file status
            fileRepository.delete(file);
            System.out.println("Database record deleted successfully");
    }

    @Override
    @Transactional
    public Optional<File> updateFile(Long id, String name, User user) {
        // Find the file
        Optional<File> fileOpt = fileRepository.findById(id);
        
        if (fileOpt.isEmpty()) {
            return Optional.empty();
        }
        
        File file = fileOpt.get();
        
        // Check folder permissions first
        if (!permissionService.hasPermission(user, file.getParentFolder(), PermissionType.UPDATE)) {
            return Optional.empty();
        }
        
        // Update the file
        file.setName(name.trim());
        return Optional.of(fileRepository.save(file));
    }

    @Override
    public Optional<File> getFileWithPermissionCheck(Long id, User user) {
        // Find the file
        Optional<File> fileOpt = fileRepository.findById(id);
        
        if (fileOpt.isEmpty()) {
            return Optional.empty();
        }
        
        File file = fileOpt.get();
        
        // Admin users can access any file
        if (user.isAdmin()) {
            return Optional.of(file);
        }
        
        // Check folder permissions for regular users
        if (!permissionService.hasPermission(user, file.getParentFolder(), PermissionType.READ)) {
            return Optional.empty();
        }
        
        return Optional.of(file);
    }

    @Override
    public List<File> getRootFiles(User user) {
        return getFilesByFolder(null, user);
    }

    @Override
    public FilePreviewDTO getFilePreview(Long id, User user) {
        // Get the file metadata with permission check
        File file = getFileMetadata(id, user);
        
        // Create preview DTO
        FilePreviewDTO previewDTO = new FilePreviewDTO();
        previewDTO.setId(file.getId());
        previewDTO.setName(file.getName());
        previewDTO.setSize(file.getSize());
        previewDTO.setType(file.getContentType());
        
        // Determine if file is previewable
        String extension = getFileExtension(file.getName()).toLowerCase();
        boolean isPreviewable = isPreviewableFile(file.getContentType(), extension);
        previewDTO.setPreviewAvailable(isPreviewable);
        
        // Set preview type based on mimetype
        String previewType = "unknown";
        if (isPreviewable) {
            if (IMAGE_MIMETYPES.contains(file.getContentType())) {
                previewType = "image";
            } else if (DOCUMENT_MIMETYPES.contains(file.getContentType())) {
                previewType = "pdf";
            } else if (GEO_MIMETYPES.contains(file.getContentType()) || GEO_EXTENSIONS.contains(extension)) {
                previewType = "map";
            }
        }
        previewDTO.setPreviewType(previewType);
        
        // Generate URL for content access
        String fileUrl = ServletUriComponentsBuilder.fromCurrentContextPath()
            .path("/api/files/")
            .path(file.getId().toString())
            .path("/content")
            .toUriString();
        previewDTO.setUrl(fileUrl);
        
        // If it's an image, use the same URL for thumbnail
        if (IMAGE_MIMETYPES.contains(file.getContentType())) {
            previewDTO.setThumbnailUrl(fileUrl);
        }
        
        return previewDTO;
    }
    
    @Override
    public Resource getFileContent(Long id, User user) {
        // Simply reuse the existing method since it already returns a Resource
        return getFile(id, user);
    }
    
    @Override
    public Map<String, Object> getGeoJsonData(Long id, User user) {
        // Get the file with permission check
        File file = getFileMetadata(id, user);
        
        // Verify it's a shapefile
        if (!isShapefile(file)) {
            throw new IllegalArgumentException("File is not a shapefile");
        }
        
        try {
            // Get file resource
            Resource fileResource = fileStorageService.getFileAsResource(file.getPath());
            
            // This is a placeholder for shapefile processing
            // In a real implementation, you would:
            // 1. Use a library like GeoTools to read the shapefile
            // 2. Convert to GeoJSON
            // 3. Return the GeoJSON data
            
            // For now, return a simple placeholder GeoJSON
            Map<String, Object> geoJson = new HashMap<>();
            geoJson.put("type", "FeatureCollection");
            
            List<Map<String, Object>> features = new ArrayList<>();
            Map<String, Object> feature = new HashMap<>();
            feature.put("type", "Feature");
            
            Map<String, Object> geometry = new HashMap<>();
            geometry.put("type", "Point");
            geometry.put("coordinates", new double[] {0, 0});
            
            Map<String, Object> properties = new HashMap<>();
            properties.put("name", file.getName());
            
            feature.put("geometry", geometry);
            feature.put("properties", properties);
            features.add(feature);
            
            geoJson.put("features", features);
            
            return geoJson;
        } catch (Exception e) {
            throw new RuntimeException("Failed to process shapefile: " + e.getMessage(), e);
        }
    }
    
    @Override
    public ShapefileMetadataDTO getShapefileMetadata(Long id, User user) {
        // Get the file with permission check
        File file = getFileMetadata(id, user);
        
        // Verify it's a shapefile
        if (!isShapefile(file)) {
            throw new IllegalArgumentException("File is not a shapefile");
        }
        
        try {
            // Get file resource
            Resource fileResource = fileStorageService.getFileAsResource(file.getPath());
            
            // This is a placeholder for shapefile metadata extraction
            // In a real implementation, you would:
            // 1. Use a library like GeoTools to read the shapefile
            // 2. Extract metadata
            // 3. Return the metadata DTO
            
            // For now, return placeholder metadata
            return ShapefileMetadataDTO.builder()
                .name(file.getName())
                .description("Shapefile data")
                .projectionInfo("EPSG:4326 - WGS 84")
                .bounds(new ShapefileMetadataDTO.BoundsDTO(90.0, -90.0, 180.0, -180.0))
                .layerCount(1)
                .attributeFields(Arrays.asList("id", "name", "value"))
                .build();
        } catch (Exception e) {
            throw new RuntimeException("Failed to extract shapefile metadata: " + e.getMessage(), e);
        }
    }
    
    @Override
    public List<Map<String, Object>> getShapefileAttributes(Long id, User user) {
        // Get the file with permission check
        File file = getFileMetadata(id, user);
        
        // Verify it's a shapefile
        if (!isShapefile(file)) {
            throw new IllegalArgumentException("File is not a shapefile");
        }
        
        try {
            // Get file resource
            Resource fileResource = fileStorageService.getFileAsResource(file.getPath());
            
            // This is a placeholder for shapefile attribute extraction
            // In a real implementation, you would:
            // 1. Use a library like GeoTools to read the shapefile
            // 2. Extract attributes
            // 3. Return the attribute data
            
            // For now, return placeholder attributes
            List<Map<String, Object>> attributes = new ArrayList<>();
            Map<String, Object> attribute1 = new HashMap<>();
            attribute1.put("id", 1);
            attribute1.put("name", "Feature 1");
            attribute1.put("value", 100);
            
            Map<String, Object> attribute2 = new HashMap<>();
            attribute2.put("id", 2);
            attribute2.put("name", "Feature 2");
            attribute2.put("value", 200);
            
            attributes.add(attribute1);
            attributes.add(attribute2);
            
            return attributes;
        } catch (Exception e) {
            throw new RuntimeException("Failed to extract shapefile attributes: " + e.getMessage(), e);
        }
    }
    
    @Override
    public Map<String, Double> getShapefileBounds(Long id, User user) {
        // Get the file with permission check
        File file = getFileMetadata(id, user);
        
        // Verify it's a shapefile
        if (!isShapefile(file)) {
            throw new IllegalArgumentException("File is not a shapefile");
        }
        
        try {
            // Get file resource
            Resource fileResource = fileStorageService.getFileAsResource(file.getPath());
            
            // This is a placeholder for shapefile bounds extraction
            // In a real implementation, you would:
            // 1. Use a library like GeoTools to read the shapefile
            // 2. Extract bounds
            // 3. Return the bounds
            
            // For now, return placeholder bounds
            Map<String, Double> bounds = new HashMap<>();
            bounds.put("north", 90.0);
            bounds.put("south", -90.0);
            bounds.put("east", 180.0);
            bounds.put("west", -180.0);
            
            return bounds;
        } catch (Exception e) {
            throw new RuntimeException("Failed to extract shapefile bounds: " + e.getMessage(), e);
        }
    }
    
    // Helper methods
    
    private String getFileExtension(String filename) {
        if (filename == null || filename.lastIndexOf(".") == -1) {
            return "";
        }
        return filename.substring(filename.lastIndexOf(".") + 1);
    }
    
    private boolean isPreviewableFile(String contentType, String extension) {
        return IMAGE_MIMETYPES.contains(contentType) || 
               DOCUMENT_MIMETYPES.contains(contentType) || 
               isShapefileByContentTypeOrExtension(contentType, extension);
    }
    
    private boolean isShapefile(File file) {
        String extension = getFileExtension(file.getName()).toLowerCase();
        return isShapefileByContentTypeOrExtension(file.getContentType(), extension);
    }
    
    private boolean isShapefileByContentTypeOrExtension(String contentType, String extension) {
        return GEO_MIMETYPES.contains(contentType) || GEO_EXTENSIONS.contains(extension.toLowerCase());
    }
}
