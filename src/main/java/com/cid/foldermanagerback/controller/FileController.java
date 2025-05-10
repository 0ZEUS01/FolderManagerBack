package com.cid.foldermanagerback.controller;

import com.cid.foldermanagerback.dto.FileDTO;
import com.cid.foldermanagerback.dto.FilePreviewDTO;
import com.cid.foldermanagerback.dto.ShapefileMetadataDTO;
import com.cid.foldermanagerback.mapper.FileMapper;
import com.cid.foldermanagerback.model.File;
import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.PermissionResult;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.repository.UserRepository;
import com.cid.foldermanagerback.service.FileService;
import com.cid.foldermanagerback.service.PermissionService;
import com.cid.foldermanagerback.exception.SecurityException;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.HashMap;

@Tag(name = "File Management", description = "File upload, download and management APIs")
@RestController
@RequestMapping("/api/files")
@CrossOrigin(origins = "http://localhost:4200", allowCredentials = "true") // Updated to allow credentials
public class FileController {

    private final FileService fileService;
    private final UserRepository userRepository;
    private final FileMapper fileMapper;
    private final PermissionService permissionService;

    public FileController(FileService fileService, UserRepository userRepository, FileMapper fileMapper, PermissionService permissionService) {
        this.fileService = fileService;
        this.userRepository = userRepository;
        this.fileMapper = fileMapper;
        this.permissionService = permissionService;
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new SecurityException("User not found"));
    }

    @Operation(summary = "Upload file", description = "Upload a new file to the system")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "File uploaded successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid file or request"),
        @ApiResponse(responseCode = "403", description = "Access denied"),
        @ApiResponse(responseCode = "409", description = "File already exists")
    })
    @PostMapping("/upload")
    public ResponseEntity<FileDTO> uploadFile(
            @Parameter(description = "File to upload") @RequestParam("file") MultipartFile file,
            @Parameter(description = "Folder ID") @RequestParam(value = "folderId", required = false) Long folderId,
            @Parameter(description = "New file name (optional)") @RequestParam(value = "newName", required = false) String newName) {
        User currentUser = getCurrentUser();
        
        // Create a dummy folder object with just the ID for the service
        Folder folder = null;
        if (folderId != null) {
            folder = new Folder();
            folder.setId(folderId);
        }
        
        try {
            // Upload the file
            File savedFile = fileService.uploadFile(file, folder, currentUser, newName);
            
            // Get permissions and convert to DTO
            PermissionResult permissions = permissionService.getUserPermissions(currentUser, savedFile.getParentFolder());
            FileDTO fileDTO = fileMapper.toDTO(savedFile, permissions);
            
            return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_JSON)
                .body(fileDTO);
        } catch (IllegalStateException e) {
            // This exception is thrown when a file with the same name already exists
            if (e.getMessage().startsWith("File already exists:")) {
                // Return 409 Conflict status
                return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(null);
            }
            return ResponseEntity.badRequest()
                .body(null);
        } catch (Exception e) {
            e.printStackTrace(); // Log the error
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(null);
        }
    }

    @Operation(summary = "Download file", description = "Download a file by its ID")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "File downloaded successfully"),
        @ApiResponse(responseCode = "404", description = "File not found"),
        @ApiResponse(responseCode = "403", description = "Access denied")
    })
    @GetMapping("/{id}")
    public ResponseEntity<Resource> getFile(@PathVariable Long id) {
        User currentUser = getCurrentUser();
        
        try {
            // Get the file metadata
            File file = fileService.getFileMetadata(id, currentUser);
            System.out.println("Downloading file: " + file.getName() + " (ID: " + id + ")");
            
            // Check explicitly if this is a shapefile component
            boolean isShapefileComponent = fileService.isShapefileComponent(file);
            System.out.println("Is shapefile component: " + isShapefileComponent);
            
            // Get the appropriate resource based on file type
            Resource fileResource;
            String contentType;
            String filename;
            
            // If this is a shapefile component, bundle all components in a zip
            if (isShapefileComponent) {
                System.out.println("Creating zip for shapefile components");
                String baseName = fileService.getShapefileBaseName(file.getName());
                // Important: Directly use getShapefileComponentsAsZip instead of getFile
                fileResource = fileService.getShapefileComponentsAsZip(file, currentUser);
                contentType = "application/zip";
                filename = baseName + ".zip";
                System.out.println("Zip created with name: " + filename);
            } else {
                System.out.println("Downloading single file");
                fileResource = fileService.getFileAsResource(file.getPath());
                contentType = file.getContentType() != null ? file.getContentType() : "application/octet-stream";
                filename = file.getName();
            }
            
            System.out.println("Preparing response with content type: " + contentType);
            return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .body(fileResource);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @Operation(summary = "Get file metadata", description = "Get file metadata by ID")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "File metadata retrieved successfully"),
        @ApiResponse(responseCode = "404", description = "File not found"),
        @ApiResponse(responseCode = "403", description = "Access denied")
    })
    @GetMapping("/metadata/{id}")
    public ResponseEntity<FileDTO> getFileMetadata(@PathVariable Long id) {
        User currentUser = getCurrentUser();
        
        return fileService.getFileWithPermissionCheck(id, currentUser)
                .map(file -> {
                    // Get permissions for response
                    PermissionResult permissions = permissionService.getUserPermissions(currentUser, file.getParentFolder());
                    
                    // Convert to DTO with permissions
                    FileDTO fileDTO = fileMapper.toDTO(file, permissions);
                    
                    return ResponseEntity.ok(fileDTO);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/folder/root")
    public ResponseEntity<List<FileDTO>> getRootFiles() {
        User currentUser = getCurrentUser();
        
        List<FileDTO> fileDTOs = fileService.getRootFiles(currentUser).stream()
                .map(file -> {
                    PermissionResult permissions = permissionService.getUserPermissions(currentUser, file.getParentFolder());
                    return fileMapper.toDTO(file, permissions);
                })
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(fileDTOs);
    }

    @GetMapping("/folder/{folderId}")
    public ResponseEntity<List<FileDTO>> getFilesByFolder(@PathVariable Long folderId) {
        User currentUser = getCurrentUser();
        
        List<FileDTO> fileDTOs = fileService.getFilesByFolder(folderId, currentUser).stream()
                .map(file -> {
                    PermissionResult permissions = permissionService.getUserPermissions(currentUser, file.getParentFolder());
                    return fileMapper.toDTO(file, permissions);
                })
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(fileDTOs);
    }

    @Operation(summary = "Delete file", description = "Delete a file by its ID")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "File deleted successfully"),
        @ApiResponse(responseCode = "404", description = "File not found"),
        @ApiResponse(responseCode = "403", description = "Access denied")
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteFile(@PathVariable Long id) {
        System.out.println("Received delete request for file ID: " + id);
        User currentUser = getCurrentUser();
        
        try {
            boolean deleted = fileService.deleteFile(id, currentUser);
            
            if (deleted) {
                System.out.println("File deleted successfully");
                return ResponseEntity.noContent().build();
            } else {
                System.out.println("File not found or could not be deleted");
                return ResponseEntity.notFound().build();
            }
        } catch (SecurityException e) {
            System.err.println("Security exception: " + e.getMessage());
            return ResponseEntity.status(403).body(e.getMessage());
        } catch (Exception e) {
            System.err.println("Error deleting file: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error deleting file: " + e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<FileDTO> updateFile(@PathVariable Long id, @RequestBody Map<String, String> body) {
        User currentUser = getCurrentUser();
        String newName = body.get("name");
        
        if (newName == null || newName.trim().isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        
        return fileService.updateFile(id, newName, currentUser)
                .map(file -> {
                    // Get permissions for response
                    PermissionResult permissions = permissionService.getUserPermissions(currentUser, file.getParentFolder());
                    
                    // Convert to DTO with permissions
                    FileDTO fileDTO = fileMapper.toDTO(file, permissions);
                    
                    return ResponseEntity.ok(fileDTO);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * Get file preview metadata
     */
    @GetMapping("/{id}/preview")
    public ResponseEntity<FilePreviewDTO> getFilePreview(@PathVariable Long id) {
        try {
            User currentUser = getCurrentUser();
            FilePreviewDTO preview = fileService.getFilePreview(id, currentUser);
            return ResponseEntity.ok(preview);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
    /**
     * Stream file content
     */
    @GetMapping("/{id}/content")
    public ResponseEntity<Resource> getFileContent(@PathVariable Long id) {
        try {
            User currentUser = getCurrentUser();
            File file = fileService.getFileMetadata(id, currentUser);
            
            // For shapefile components, we don't provide inline preview
            // Instead we direct to the download endpoint
            if (fileService.isShapefileComponent(file)) {
                return ResponseEntity.status(HttpStatus.FOUND)
                    .header(HttpHeaders.LOCATION, "/api/files/" + id)
                    .build();
            }
            
            // For regular files, stream the content
            Resource fileResource = fileService.getFileContent(id, currentUser);
            
            String contentType = file.getContentType() != null ? 
                file.getContentType() : "application/octet-stream";
                
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + file.getName() + "\"")
                    .body(fileResource);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
    /**
     * Get GeoJSON data from shapefile
     */
    @GetMapping("/{id}/geo")
    public ResponseEntity<Map<String, Object>> getGeoJsonData(@PathVariable Long id) {
        try {
            System.out.println("GET /api/files/" + id + "/geo - Request for GeoJSON data");
            User currentUser = getCurrentUser();
            Map<String, Object> geoJson = fileService.getGeoJsonData(id, currentUser);
            System.out.println("GeoJSON data generated for file ID: " + id);
            System.out.println("GeoJSON data type: " + geoJson.get("type"));
            System.out.println("GeoJSON features count: " + 
                (geoJson.containsKey("features") ? ((List<?>) geoJson.get("features")).size() : "none"));
            return ResponseEntity.ok(geoJson);
        } catch (SecurityException e) {
            System.err.println("Security exception when accessing GeoJSON data: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        } catch (IllegalArgumentException e) {
            System.err.println("Invalid argument when accessing GeoJSON data: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        } catch (Exception e) {
            System.err.println("Error generating GeoJSON data: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
    /**
     * Get shapefile metadata
     */
    @GetMapping("/{id}/geo/metadata")
    public ResponseEntity<ShapefileMetadataDTO> getShapefileMetadata(@PathVariable Long id) {
        try {
            System.out.println("GET /api/files/" + id + "/geo/metadata - Request for shapefile metadata");
            User currentUser = getCurrentUser();
            ShapefileMetadataDTO metadata = fileService.getShapefileMetadata(id, currentUser);
            System.out.println("Shapefile metadata generated for file ID: " + id);
            System.out.println("Shapefile name: " + metadata.getName());
            System.out.println("Shapefile geometry type: " + metadata.getGeometryType());
            return ResponseEntity.ok(metadata);
        } catch (SecurityException e) {
            System.err.println("Security exception when accessing shapefile metadata: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        } catch (IllegalArgumentException e) {
            System.err.println("Invalid argument when accessing shapefile metadata: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        } catch (Exception e) {
            System.err.println("Error generating shapefile metadata: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
    /**
     * Get shapefile attributes
     */
    @GetMapping("/{id}/geo/attributes")
    public ResponseEntity<List<Map<String, Object>>> getShapefileAttributes(@PathVariable Long id) {
        try {
            User currentUser = getCurrentUser();
            List<Map<String, Object>> attributes = fileService.getShapefileAttributes(id, currentUser);
            return ResponseEntity.ok(attributes);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
    
    /**
     * Get shapefile bounds
     */
    @GetMapping("/{id}/geo/bounds")
    public ResponseEntity<Map<String, Double>> getShapefileBounds(@PathVariable Long id) {
        try {
            User currentUser = getCurrentUser();
            Map<String, Double> bounds = fileService.getShapefileBounds(id, currentUser);
            return ResponseEntity.ok(bounds);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    /**
     * Find a shapefile component with the given extension in the same folder
     */
    @GetMapping("/{id}/shapefile/find-component")
    public ResponseEntity<Long> findShapefileComponent(
            @PathVariable Long id,
            @RequestParam(value = "extension", defaultValue = "shp") String extension) {
        try {
            System.out.println("GET /api/files/" + id + "/shapefile/find-component?extension=" + extension);
            User currentUser = getCurrentUser();
            
            // Get the file metadata
            File file = fileService.getFileMetadata(id, currentUser);
            System.out.println("Finding " + extension + " component for file: " + file.getName() + " (ID: " + id + ")");
            
            // Try to find a component with the specified extension
            Optional<File> componentFile = fileService.findShapefileComponentByExtension(file, extension, currentUser);
            
            if (componentFile.isPresent()) {
                System.out.println("Found " + extension + " component: " + componentFile.get().getName() + 
                    " (ID: " + componentFile.get().getId() + ")");
                return ResponseEntity.ok(componentFile.get().getId());
            } else {
                System.out.println("No " + extension + " component found for file: " + file.getName());
                return ResponseEntity.notFound().build();
            }
        } catch (SecurityException e) {
            System.err.println("Security exception when finding shapefile component: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        } catch (Exception e) {
            System.err.println("Error finding shapefile component: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/exists")
    @Operation(summary = "Check if file exists", description = "Check if a file with the given name exists in the specified folder")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Success"),
        @ApiResponse(responseCode = "403", description = "Access denied")
    })
    public ResponseEntity<Map<String, Boolean>> fileExists(
            @Parameter(description = "File name to check") @RequestParam("fileName") String fileName,
            @Parameter(description = "Folder ID (optional, root if not provided)") @RequestParam(value = "folderId", required = false) Long folderId) {
        
        User currentUser = getCurrentUser();
        boolean exists = fileService.fileExistsInFolder(fileName, folderId, currentUser);
        
        Map<String, Boolean> response = new HashMap<>();
        response.put("exists", exists);
        
        return ResponseEntity.ok(response);
    }
}
