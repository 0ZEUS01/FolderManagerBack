package com.cid.foldermanagerback.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.*;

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
        try {
            Path path = Paths.get(filePath);
            Resource resource = new UrlResource(path.toUri());
            
            if (resource.exists() && resource.isReadable()) {
                return resource;
            } else {
                throw new RuntimeException("File is not readable or does not exist: " + filePath);
            }
        } catch (MalformedURLException ex) {
            throw new RuntimeException("Malformed URL for file: " + filePath, ex);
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
}
