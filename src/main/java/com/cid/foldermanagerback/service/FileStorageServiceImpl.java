package com.cid.foldermanagerback.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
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
            // Build the folder path: uploadDir/folderId
            Path folderPath = Paths.get(uploadDir, String.valueOf(folderId)).toAbsolutePath().normalize();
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
}
