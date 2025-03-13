package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.model.File;
import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.PermissionType;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.repository.FileRepository;
import com.cid.foldermanagerback.repository.FolderRepository;
import com.cid.foldermanagerback.exception.SecurityException;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;
import java.nio.file.Paths;
import java.io.IOException;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.Collections;

@Service
public class FileServiceImpl implements FileService {

    private final FileRepository fileRepository;
    private final FolderRepository folderRepository;
    private final FileStorageService fileStorageService;
    private final PermissionService permissionService;

    public FileServiceImpl(FileRepository fileRepository, 
                           FolderRepository folderRepository,
                           FileStorageService fileStorageService,
                           PermissionService permissionService) {
        this.fileRepository = fileRepository;
        this.folderRepository = folderRepository;
        this.fileStorageService = fileStorageService;
        this.permissionService = permissionService;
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
        
        // Try to determine content type
        try {
            file.setContentType(multipartFile.getContentType());
        } catch (Exception e) {
            file.setContentType("application/octet-stream"); // Default content type
        }
        
        // Save the file first
        File savedFile = fileRepository.save(file);
        
        // Grant full permissions to the user who uploaded the file
        permissionService.setUserPermission(user, savedFile.getParentFolder(), true, true, true, true);
        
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
        Optional<File> fileOpt = fileRepository.findById(id);
        
        if (fileOpt.isEmpty()) {
            throw new IllegalArgumentException("File not found");
        }
        
        File file = fileOpt.get();
        Folder parentFolder = file.getParentFolder();
        
        // Check if user has read permission in the parent folder
        if (!permissionService.hasPermission(user, parentFolder, PermissionType.READ)) {
            throw new SecurityException("You don't have permission to view this file");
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
        
        // Check if user has read permission in the folder
        if (!permissionService.hasPermission(user, folder, PermissionType.READ)) {
            return Collections.emptyList();
        }
        
        // Return all files in this folder
        return fileRepository.findByParentFolder(folder);
    }

    @Override
    public boolean deleteFile(Long id, User user) {
        Optional<File> fileOpt = fileRepository.findById(id);
        
        if (fileOpt.isEmpty()) {
            return false;
        }
        
        File file = fileOpt.get();
        Folder parentFolder = file.getParentFolder();
        
        // Check if user has delete permission in the parent folder
        if (!permissionService.hasPermission(user, parentFolder, PermissionType.DELETE)) {
            throw new SecurityException("You don't have permission to delete this file");
        }
        
        // Delete the physical file first
        boolean physicalFileDeleted = fileStorageService.deleteFile(file.getPath());
        
        if (physicalFileDeleted) {
            // Then delete the database record
            fileRepository.delete(file);
            return true;
        }
        
        return false;
    }
}
