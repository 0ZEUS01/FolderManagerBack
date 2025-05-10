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

// GeoTools imports
import org.geotools.data.shapefile.ShapefileDataStore;
import org.geotools.data.simple.SimpleFeatureCollection;
import org.geotools.data.simple.SimpleFeatureIterator;
import org.geotools.data.simple.SimpleFeatureSource;
import org.geotools.geometry.jts.ReferencedEnvelope;
import org.geotools.referencing.CRS;
import org.opengis.feature.simple.SimpleFeature;
import org.opengis.feature.simple.SimpleFeatureType;
import org.opengis.feature.type.AttributeDescriptor;
import org.opengis.feature.type.GeometryDescriptor;
import org.opengis.referencing.crs.CoordinateReferenceSystem;
import org.locationtech.jts.geom.Geometry;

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
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

import com.cid.foldermanagerback.util.ShapefileUtil;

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
    
    // Shapefile related extensions
    private static final Set<String> SHAPEFILE_EXTENSIONS = new HashSet<>(Arrays.asList(
        "shp", "shx", "dbf", "prj", "cpg", "qix", "qmd"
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
    @Transactional
    public File uploadFile(MultipartFile multipartFile, Folder folder, User user, String newName) {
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
        
        // Use the new name if provided, otherwise use the original filename
        String fileName = newName != null ? newName : multipartFile.getOriginalFilename();
        
        // Check for existing files with the same name, but don't auto-delete
        List<File> existingFiles = Collections.emptyList();
        if (fileName != null) {
            if (parentFolder != null) {
                existingFiles = fileRepository.findByParentFolder(parentFolder).stream()
                    .filter(f -> f.getName().equals(fileName))
                    .collect(Collectors.toList());
            } else {
                existingFiles = fileRepository.findByParentFolderIsNull().stream()
                    .filter(f -> f.getName().equals(fileName))
                    .collect(Collectors.toList());
            }
            
            // If there are existing files and we don't have a newName parameter (which explicitly indicates intention to replace)
            // throw an exception to let the client know about the conflict
            if (!existingFiles.isEmpty() && newName == null) {
                throw new IllegalStateException("File already exists: " + fileName);
            }
            
            // Only delete existing files if newName is provided (explicitly indicating replace intention)
            if (!existingFiles.isEmpty() && newName != null) {
                // Delete any existing files with the same name
                for (File existingFile : existingFiles) {
                    // For shapefiles, delete all related components
                    if (isShapefileComponent(existingFile)) {
                        String baseName = getShapefileBaseName(existingFile.getName());
                        Long folderId = parentFolder != null ? parentFolder.getId() : null;
                        
                        // Find and delete all related shapefile components
                        List<File> components = findRelatedShapefileComponents(folderId, baseName);
                        for (File component : components) {
                            try {
                                // Delete the physical file if it exists
                                fileStorageService.deleteFile(component.getPath());
                                // Delete access history
                                accessHistoryRepository.deleteByFileId(component.getId());
                                // Delete the file record
                                fileRepository.delete(component);
                            } catch (Exception e) {
                                System.err.println("Error deleting component: " + e.getMessage());
                            }
                        }
                    } else {
                        try {
                            // Delete the physical file if it exists
                            fileStorageService.deleteFile(existingFile.getPath());
                            // Delete access history
                            accessHistoryRepository.deleteByFileId(existingFile.getId());
                            // Delete the file record
                            fileRepository.delete(existingFile);
                        } catch (Exception e) {
                            System.err.println("Error deleting file: " + e.getMessage());
                        }
                    }
                }
            }
        }
        
        // Create the file database record first to get the ID
        File file = new File();
        file.setName(fileName);
        file.setParentFolder(parentFolder); // Will be null for root files
        file.setSize(multipartFile.getSize()); // Set the file size
        
        // Try to determine content type
        try {
            file.setContentType(multipartFile.getContentType());
        } catch (Exception e) {
            file.setContentType("application/octet-stream"); // Default content type
        }
        
        // Save the file first to get an ID
        File savedFile = fileRepository.save(file);
        
        // Now store the physical file with ID in the filename
        String filePath = fileStorageService.storeFile(multipartFile, folder != null ? folder.getId() : null, savedFile.getId());
        
        // Update the file path
        savedFile.setPath(filePath);
        savedFile = fileRepository.save(savedFile);
        
        // Grant full permissions to the user who uploaded the file
        permissionService.setUserPermission(user, parentFolder, true, true, true, true);
        
        return savedFile;
    }

    @Override
    public Resource getFile(Long id, User user) {
        // Get the file metadata
        File file = getFileMetadata(id, user);
        
        // If this is a shapefile component, always return all related components as a zip
        if (isShapefileComponent(file)) {
            try {
                // Get the base name of the file
                String baseName = getShapefileBaseName(file.getName());
                
                // Find the parent folder ID
                Folder parentFolder = file.getParentFolder();
                Long folderId = parentFolder != null ? parentFolder.getId() : null;
                
                // Find all related components
                List<File> components = findRelatedShapefileComponents(folderId, baseName);
                
                // Create and return a zip with all components
                return fileStorageService.createZipFromFiles(components, baseName);
            } catch (IOException e) {
                throw new RuntimeException("Failed to create zip file for shapefile components: " + e.getMessage(), e);
            }
        }
        
        // For non-shapefile files, return the single file as a resource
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
        List<File> files;
        
        if (folderId == null) {
            // Return files without a parent folder
            files = fileRepository.findByParentFolderIsNull();
        } else {
        Optional<Folder> folderOpt = folderRepository.findById(folderId);
        
        if (folderOpt.isEmpty()) {
            return Collections.emptyList();
        }
        
        Folder folder = folderOpt.get();
        
        // Admin users can see all files
        if (user.isAdmin()) {
                files = fileRepository.findByParentFolder(folder);
            } else {
                // Check if user has read permission in the folder
                if (!permissionService.hasPermission(user, folder, PermissionType.READ)) {
                    return Collections.emptyList();
                }
                
                // Return all files in this folder
                files = fileRepository.findByParentFolder(folder);
            }
        }
        
        // Group shapefile components and return only the .shp file (or first component if .shp not present)
        return groupShapefileComponents(files);
    }

    /**
     * Groups shapefile components together and returns a list where each shapefile group
     * is represented by a single file (preferably the .shp file)
     * 
     * @param files List of all files
     * @return List with shapefile groups consolidated
     */
    private List<File> groupShapefileComponents(List<File> files) {
        if (files == null || files.isEmpty()) {
            return Collections.emptyList();
        }
        
        List<File> result = new ArrayList<>();
        Map<String, List<File>> shapefileGroups = new HashMap<>();
        Map<String, File> regularFiles = new HashMap<>(); // To deduplicate regular files by name
        
        // First pass: identify shapefile components and group them by base name
        // Also deduplicate regular files by name (keeping only the latest version)
        for (File file : files) {
            if (isShapefileComponent(file)) {
                String baseName = getShapefileBaseName(file.getName());
                shapefileGroups.computeIfAbsent(baseName, k -> new ArrayList<>()).add(file);
            } else {
                // For regular files, keep only one instance per filename (the latest one with highest ID)
                String fileName = file.getName();
                if (!regularFiles.containsKey(fileName) || 
                    file.getId() > regularFiles.get(fileName).getId()) {
                    regularFiles.put(fileName, file);
                }
            }
        }
        
        // Add deduplicated regular files to the result
        result.addAll(regularFiles.values());
        
        // Second pass: for each shapefile group, select a representative file (prioritize .shp)
        for (List<File> components : shapefileGroups.values()) {
            if (components.isEmpty()) {
                continue;
            }
            
            // Try to find the .shp file first, as it's the main file
            Optional<File> shpFile = components.stream()
                .filter(f -> f.getName().toLowerCase().endsWith(".shp"))
                .findFirst();
            
            if (shpFile.isPresent()) {
                result.add(shpFile.get());
            } else {
                // If no .shp file, use the first component
                result.add(components.get(0));
            }
        }
        
        return result;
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
        if (!user.isAdmin() && !permissionService.hasPermission(user, file.getParentFolder(), PermissionType.DELETE)) {
            System.out.println("User does not have delete permission");
            throw new SecurityException("You don't have permission to delete this file");
        }
        
        try {
            // If this is a shapefile component, delete all related files
            if (isShapefileComponent(file)) {
                // Get the base name
                String baseName = getShapefileBaseName(file.getName());
                
                // Get parent folder ID
                Folder parentFolder = file.getParentFolder();
                Long folderId = parentFolder != null ? parentFolder.getId() : null;
                
                // Find all related components
                List<File> components = findRelatedShapefileComponents(folderId, baseName);
                System.out.println("Found " + components.size() + " shapefile components to delete for " + baseName);
                
                // Delete each component
                for (File component : components) {
                    // Delete access history first
                    accessHistoryRepository.deleteByFileId(component.getId());
                    
                    // Delete the physical file
                    fileStorageService.deleteFile(component.getPath());
                    
                    // Delete the database record
                    fileRepository.delete(component);
                }
                
                return true;
            } else {
                // Regular file deletion
                // Delete access history first
                accessHistoryRepository.deleteByFileId(file.getId());
                
                // Delete the physical file
                fileStorageService.deleteFile(file.getPath());
                
                // Delete the database record
                fileRepository.delete(file);
                
                return true;
            }
        } catch (Exception e) {
            System.err.println("Error during file deletion: " + e.getMessage());
            e.printStackTrace();
            return false;
        }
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
        
        // If this is a shapefile component, update all related files
        if (isShapefileComponent(file)) {
            // Get the base name and new base name
            String currentBaseName = getShapefileBaseName(file.getName());
            String newBaseName = name.trim();
            
            // If new name has extension, extract just the base name
            if (newBaseName.contains(".")) {
                newBaseName = getShapefileBaseName(newBaseName);
            }
            
            // Get parent folder ID
            Folder parentFolder = file.getParentFolder();
            Long folderId = parentFolder != null ? parentFolder.getId() : null;
            
            // Find all related components
            List<File> components = findRelatedShapefileComponents(folderId, currentBaseName);
            
            // Update each component name
            for (File component : components) {
                String extension = getFileExtension(component.getName());
                component.setName(newBaseName + "." + extension);
                fileRepository.save(component);
            }
            
            // Return the updated main file
            return Optional.of(file);
        } else {
            // Regular file update
        file.setName(name.trim());
        return Optional.of(fileRepository.save(file));
        }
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
            System.err.println("File is not a shapefile: " + file.getName());
            throw new IllegalArgumentException("File is not a shapefile");
        }
        
        try {
            // For large files, check if we should skip processing and return a placeholder
            long fileSize = 0;
            try {
                Path filePath = Paths.get(file.getPath());
                if (Files.exists(filePath)) {
                    fileSize = Files.size(filePath);
                    if (fileSize > 300 * 1024 * 1024) { // 300MB threshold
                        System.err.println("Extremely large shapefile detected (" + (fileSize / (1024*1024)) + 
                                         "MB). Using progressive loading approach.");
                        
                        // For very large files, return a simplified placeholder with metadata
                        Map<String, Object> placeholderJson = createPlaceholderGeoJson(file);
                        placeholderJson.put("largeFile", true);
                        placeholderJson.put("fileSizeMB", fileSize / (1024*1024));
                        placeholderJson.put("progressiveLoading", true);
                        
                        // Try to get at least the metadata
                        try {
                            ShapefileMetadataDTO metadata = getShapefileMetadata(id, user);
                            if (metadata != null) {
                                Map<String, Object> metadataMap = new HashMap<>();
                                metadataMap.put("geometryType", metadata.getGeometryType());
                                metadataMap.put("featureCount", metadata.getFeatureCount());
                                metadataMap.put("attributeFields", metadata.getAttributeFields());
                                placeholderJson.put("metadata", metadataMap);
                            }
                        } catch (Exception e) {
                            System.err.println("Could not get metadata for large file: " + e.getMessage());
                        }
                        
                        return placeholderJson;
                    }
                }
            } catch (Exception e) {
                System.err.println("Error checking file size: " + e.getMessage());
                // Continue with normal processing if file size check fails
            }
            
            // Get file resource
            Resource fileResource = fileStorageService.getFileAsResource(file.getPath());
            
            try {
                // Get URL from resource
                URL shapefileUrl = fileResource.getURL();
                
                try {
                    // Use ShapefileUtil to convert to GeoJSON with explicit try-catch for debugging
                    Map<String, Object> geoJson = com.cid.foldermanagerback.util.ShapefileUtil.shapefileToGeoJson(shapefileUrl);
                    
                    List<Map<String, Object>> features = (List<Map<String, Object>>) geoJson.get("features");
                    
                    return geoJson;
                } catch (OutOfMemoryError oom) {
                    System.err.println("OUT OF MEMORY ERROR processing shapefile: " + oom.getMessage());
                    oom.printStackTrace();
                    // Handle memory error specifically
                    Map<String, Object> errorJson = createPlaceholderGeoJson(file);
                    errorJson.put("error", "Memory limit exceeded while processing shapefile");
                    return errorJson;
                } catch (Exception e) {
                    System.err.println("DETAILED ERROR processing shapefile: " + e.getMessage());
                    e.printStackTrace();
                    
                    // Fall back to placeholder data with error info
                    Map<String, Object> errorJson = createPlaceholderGeoJson(file);
                    errorJson.put("error", "Error details: " + e.getClass().getName() + " - " + e.getMessage());
                    return errorJson;
                }
            } catch (Exception e) {
                System.err.println("Error getting URL from resource: " + e.getMessage());
                e.printStackTrace();
                
                // Fall back to placeholder data if there's an error
                return createPlaceholderGeoJson(file);
            }
        } catch (Exception e) {
            System.err.println("Error generating GeoJSON data: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Failed to process shapefile: " + e.getMessage(), e);
        }
    }
    
    /**
     * Create a placeholder GeoJSON object with a single point
     */
    private Map<String, Object> createPlaceholderGeoJson(File file) {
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
        properties.put("error", "Error processing shapefile - using placeholder data");
            
            feature.put("geometry", geometry);
            feature.put("properties", properties);
            features.add(feature);
            
            geoJson.put("features", features);
            
        System.out.println("Created placeholder GeoJSON with 1 feature");
            return geoJson;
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
            
            try {
                // Get URL from resource
                URL shapefileUrl = fileResource.getURL();
                
                // Use ShapefileUtil to get metadata
                Map<String, Object> metadata = com.cid.foldermanagerback.util.ShapefileUtil.getShapefileMetadata(shapefileUrl);
                
                // Build DTO from metadata
                String geometryType = metadata.get("geometryType") != null ? metadata.get("geometryType").toString() : "Point";
                String projectionInfo = metadata.get("projectionInfo") != null ? metadata.get("projectionInfo").toString() : "Unknown";
                
                @SuppressWarnings("unchecked")
                Map<String, Double> bounds = (Map<String, Double>) metadata.get("bounds");
                ShapefileMetadataDTO.BoundsDTO boundsDTO = null;
                
                if (bounds != null) {
                    boundsDTO = new ShapefileMetadataDTO.BoundsDTO(
                        bounds.get("north"),
                        bounds.get("south"),
                        bounds.get("east"),
                        bounds.get("west")
                    );
                } else {
                    // Default bounds if not available
                    boundsDTO = new ShapefileMetadataDTO.BoundsDTO(90.0, -90.0, 180.0, -180.0);
                }
                
                @SuppressWarnings("unchecked")
                List<String> attributeFields = (List<String>) metadata.get("attributeFields");
                if (attributeFields == null) {
                    attributeFields = Arrays.asList("id", "name", "value");
                }
                
                Integer featureCount = metadata.get("featureCount") != null 
                    ? ((Number) metadata.get("featureCount")).intValue() 
                    : 0;
                        
                return ShapefileMetadataDTO.builder()
                    .name(file.getName())
                    .description("Shapefile data")
                    .geometryType(geometryType)
                    .projectionInfo(projectionInfo)
                    .bounds(boundsDTO)
                    .layerCount(1)
                    .attributeFields(attributeFields)
                    .featureCount(featureCount)
                    .build();
            } catch (Exception e) {
                System.err.println("Error extracting metadata with GeoTools: " + e.getMessage());
                e.printStackTrace();
                
                // Fall back to placeholder metadata
                return ShapefileMetadataDTO.builder()
                    .name(file.getName())
                    .description("Shapefile data")
                    .geometryType("Point")
                    .projectionInfo("EPSG:4326 - WGS 84")
                    .bounds(new ShapefileMetadataDTO.BoundsDTO(90.0, -90.0, 180.0, -180.0))
                    .layerCount(1)
                    .attributeFields(Arrays.asList("id", "name", "value"))
                    .featureCount(0)
                    .build();
            }
        } catch (Exception e) {
            System.err.println("Error extracting shapefile metadata: " + e.getMessage());
            e.printStackTrace();
            
            // Fall back to placeholder metadata
            return ShapefileMetadataDTO.builder()
                .name(file.getName())
                .description("Shapefile data")
                .geometryType("Point")
                .projectionInfo("EPSG:4326 - WGS 84")
                .bounds(new ShapefileMetadataDTO.BoundsDTO(90.0, -90.0, 180.0, -180.0))
                .layerCount(1)
                .attributeFields(Arrays.asList("id", "name", "value"))
                .featureCount(0)
                .build();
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
        if (file == null) return false;
        
        String contentType = file.getContentType();
        String extension = getFileExtension(file.getName()).toLowerCase();
        
        return isShapefileByContentTypeOrExtension(contentType, extension);
    }
    
    private boolean isShapefileByContentTypeOrExtension(String contentType, String extension) {
        // First check by content type
        if (contentType != null && GEO_MIMETYPES.contains(contentType.toLowerCase())) {
            return true;
        }
        
        // Then check by extension
        return extension != null && SHAPEFILE_EXTENSIONS.contains(extension.toLowerCase());
    }

    /**
     * Check if a file is part of a shapefile group (has .shp, .shx, .dbf, .prj, or .cpg extension)
     */
    @Override
    public boolean isShapefileComponent(File file) {
        if (file == null || file.getName() == null) {
            return false;
        }
        
        String extension = getFileExtension(file.getName()).toLowerCase();
        return SHAPEFILE_EXTENSIONS.contains(extension);
    }
    
    /**
     * Get the base name of a shapefile (without extension)
     */
    @Override
    public String getShapefileBaseName(String filename) {
        if (filename == null) {
            return null;
        }
        
        int lastDotIndex = filename.lastIndexOf('.');
        if (lastDotIndex > 0) {
            return filename.substring(0, lastDotIndex);
        }
        
        return filename;
    }
    
    /**
     * Get all related shapefile components as a zip resource for download
     */
    @Override
    public Resource getShapefileComponentsAsZip(File file, User user) {
        if (file == null || !isShapefileComponent(file)) {
            throw new IllegalArgumentException("Not a valid shapefile component");
        }
        
        // Get base file name
        String baseName = getShapefileBaseName(file.getName());
        
        // Find the parent folder
        Folder parentFolder = file.getParentFolder();
        Long folderId = parentFolder != null ? parentFolder.getId() : null;
        
        // Get all related components
        List<File> components = findRelatedShapefileComponents(folderId, baseName);
        
        if (components.isEmpty()) {
            throw new IllegalArgumentException("No shapefile components found");
        }
        
        // Create a zip with all the components
        try {
            return fileStorageService.createZipFromFiles(components, baseName);
        } catch (IOException e) {
            throw new RuntimeException("Failed to create zip file: " + e.getMessage(), e);
        }
    }
    
    /**
     * Find all related shapefile components with the same base name
     * @param folderId The folder ID to search in
     * @param baseName The base filename without extension
     * @return List of files that are part of the same shapefile group
     */
    private List<File> findRelatedShapefileComponents(Long folderId, String baseName) {
        if (folderId == null || baseName == null) {
            return Collections.emptyList();
        }
        
        // Get all files in the folder
        Folder folder = folderRepository.findById(folderId).orElse(null);
        if (folder == null) {
            return Collections.emptyList();
        }
        
        System.out.println("Looking for shapefile components with base name: " + baseName);
        
        // Find files with the same base name and shapefile extensions
        List<File> components = fileRepository.findByParentFolder(folder).stream()
            .filter(file -> {
                String fileName = file.getName();
                String fileBaseName = getShapefileBaseName(fileName);
                String extension = getFileExtension(fileName).toLowerCase();
                
                boolean isMatch = baseName.equals(fileBaseName) && SHAPEFILE_EXTENSIONS.contains(extension);
                if (isMatch) {
                    System.out.println("Found shapefile component: " + fileName);
                }
                return isMatch;
            })
            .collect(Collectors.toList());
        
        System.out.println("Total shapefile components found: " + components.size());
        return components;
    }

    /**
     * Get the file as a resource directly from storage
     */
    @Override
    public Resource getFileAsResource(String filePath) {
        return fileStorageService.getFileAsResource(filePath);
    }

    /**
     * Find a shapefile component by base name in the same folder
     */
    @Override
    public Optional<File> findShapefileComponentByExtension(File file, String extension, User user) {
        if (file == null) {
            return Optional.empty();
        }

        // Get the base name of the file (without extension)
        String fileName = file.getName();
        String baseName = getShapefileBaseName(fileName);
        
        // Find the parent folder
        Folder parentFolder = file.getParentFolder();
        if (parentFolder == null) {
            return Optional.empty();
        }
        
        // Get all files in the same folder
        List<File> folderFiles;
        if (user.isAdmin()) {
            folderFiles = fileRepository.findByParentFolder(parentFolder);
        } else {
            // Check if user has read permission in the folder
            if (!permissionService.hasPermission(user, parentFolder, PermissionType.READ)) {
                return Optional.empty();
            }
            folderFiles = fileRepository.findByParentFolder(parentFolder);
        }
        
        // Find the file with the same base name and the specified extension
        Optional<File> result = folderFiles.stream()
            .filter(f -> {
                String fName = f.getName();
                String fExt = getFileExtension(fName).toLowerCase();
                String fBase = getShapefileBaseName(fName);
                
                return fBase.equals(baseName) && fExt.equals(extension.toLowerCase());
            })
            .findFirst();
        
        return result;
    }
    
    @Override
    public boolean fileExistsInFolder(String fileName, Long folderId, User user) {
        // If no filename provided, return false
        if (fileName == null || fileName.trim().isEmpty()) {
            return false;
        }
        
        // Check permissions and get folder
        Folder folder = null;
        if (folderId != null) {
            Optional<Folder> folderOpt = folderRepository.findById(folderId);
            if (folderOpt.isEmpty()) {
                return false; // Folder does not exist
            }
            
            folder = folderOpt.get();
            
            // Check if user has read permission in the folder
            if (!permissionService.hasPermission(user, folder, PermissionType.READ)) {
                return false; // No permission to read, so we return false
            }
        }
        
        // Check if file exists
        Optional<File> existingFile;
        if (folder != null) {
            existingFile = fileRepository.findByNameAndParentFolder(fileName, folder);
        } else {
            existingFile = fileRepository.findByNameAndParentFolderIsNull(fileName);
        }
        
        return existingFile.isPresent();
    }
}
