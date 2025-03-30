package com.cid.foldermanagerback.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.OutputStream;
import java.net.MalformedURLException;
import java.nio.file.*;
import java.util.List;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import com.cid.foldermanagerback.model.File;

@Service
public class FileStorageServiceImpl implements FileStorageService {

    // Base directory where files will be stored
    @Value("${file.upload-dir}")
    private String uploadDir;

    @Override
    public String storeFile(MultipartFile file, Long folderId) {
        // Clean file name
        String fileName = StringUtils.cleanPath(file.getOriginalFilename());
        try {
            // Build the folder path: uploadDir/folderId or uploadDir/root for root files
            Path folderPath = folderId != null ? 
                Paths.get(uploadDir, String.valueOf(folderId)).toAbsolutePath().normalize() :
                Paths.get(uploadDir, "root").toAbsolutePath().normalize();
            
            Files.createDirectories(folderPath);

            // Resolve the file path and copy file
            Path targetLocation = folderPath.resolve(fileName);
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

            // Return the file's local link (or path)
            return targetLocation.toString();
        } catch (IOException ex) {
            throw new RuntimeException("Could not store file " + fileName + ". Please try again!", ex);
        }
    }

    @Override
    public byte[] loadFileAsResource(String filePath) {
        try {
            Path path = Paths.get(filePath);
            return Files.readAllBytes(path);
        } catch (IOException ex) {
            throw new RuntimeException("File not found " + filePath, ex);
        }
    }
    
    @Override
    public Resource getFileAsResource(String filePath) {
        System.out.println("Getting file as resource from path: " + filePath);
        
        try {
            if (filePath == null || filePath.trim().isEmpty()) {
                throw new RuntimeException("File path is null or empty");
            }

            Path path = Paths.get(filePath);
            
            // Check if the file exists before even creating a resource
            if (!Files.exists(path)) {
                System.err.println("File does not exist at path: " + path.toAbsolutePath());
                
                // For shapefiles specifically, check parent directory to help with debugging
                if (path.toString().toLowerCase().endsWith(".shp") || 
                    path.toString().toLowerCase().endsWith(".dbf") ||
                    path.toString().toLowerCase().endsWith(".shx")) {
                    
                    Path parentDir = path.getParent();
                    if (Files.exists(parentDir)) {
                        System.out.println("Parent directory exists. Files in directory:");
                        try {
                            Files.list(parentDir).forEach(p -> 
                                System.out.println("  - " + p.getFileName() + 
                                (Files.isReadable(p) ? " (readable)" : " (NOT readable)")));
                        } catch (IOException e) {
                            System.err.println("Error listing parent directory: " + e.getMessage());
                        }
                    } else {
                        System.err.println("Parent directory does not exist: " + parentDir);
                    }
                }
                
                throw new RuntimeException("File is not readable or does not exist: " + filePath);
            }
            
            // Check if the file is readable
            if (!Files.isReadable(path)) {
                System.err.println("File exists but is not readable: " + path.toAbsolutePath());
                throw new RuntimeException("File exists but is not readable: " + filePath);
            }
            
            Resource resource = new UrlResource(path.toUri());
            
            if (resource.exists() && resource.isReadable()) {
                System.out.println("Successfully loaded resource: " + path.toAbsolutePath());
                return resource;
            } else {
                System.err.println("Resource exists=" + resource.exists() + ", readable=" + resource.isReadable());
                throw new RuntimeException("File is not readable or does not exist: " + filePath);
            }
        } catch (MalformedURLException ex) {
            System.err.println("Malformed URL for file: " + filePath + " - " + ex.getMessage());
            throw new RuntimeException("Malformed URL for file: " + filePath, ex);
        } catch (RuntimeException ex) {
            // Rethrow runtime exceptions with the original message
            System.err.println("Runtime exception accessing file: " + ex.getMessage());
            throw ex;
        } catch (Exception ex) {
            // Catch any other unexpected exceptions
            System.err.println("Unexpected error accessing file: " + ex.getMessage());
            ex.printStackTrace();
            throw new RuntimeException("Unexpected error accessing file: " + filePath, ex);
        }
    }
    
    @Override
    public boolean deleteFile(String filePath) {
        try {
            Path path = Paths.get(filePath);
            return Files.deleteIfExists(path);
        } catch (IOException ex) {
            // Log the error
            System.err.println("Error deleting file: " + ex.getMessage());
            return false;
        }
    }

    @Override
    public Resource createZipFromFiles(List<File> files, String zipBaseName) throws IOException {
        if (files == null || files.isEmpty()) {
            throw new IllegalArgumentException("No files provided for zip creation");
        }
        
        System.out.println("Creating zip from " + files.size() + " files with base name: " + zipBaseName);
        
        // Create a temporary directory to store the zip file
        Path tempDir = Paths.get(uploadDir, "temp");
        Files.createDirectories(tempDir);
        
        // Create a unique name for the zip file to avoid collisions
        String zipFileName = zipBaseName + "_" + UUID.randomUUID().toString() + ".zip";
        Path zipFile = tempDir.resolve(zipFileName);
        
        System.out.println("Creating zip file at: " + zipFile);
        
        // Create the zip file with all components
        try (OutputStream os = Files.newOutputStream(zipFile);
             ZipOutputStream zos = new ZipOutputStream(os)) {
            
            for (File file : files) {
                Path filePath = Paths.get(file.getPath());
                System.out.println("Adding to zip: " + file.getName() + " from " + filePath);
                
                if (Files.exists(filePath)) {
                    // Add file to zip with just the file name (not the full path)
                    ZipEntry zipEntry = new ZipEntry(file.getName());
                    zos.putNextEntry(zipEntry);
                    Files.copy(filePath, zos);
                    zos.closeEntry();
                    System.out.println("Added " + file.getName() + " to zip successfully");
                } else {
                    System.out.println("WARNING: File does not exist at path: " + filePath);
                }
            }
        }
        
        // Return the zip file as a resource
        System.out.println("Zip creation complete: " + zipFile);
        return new UrlResource(zipFile.toUri());
    }
}
