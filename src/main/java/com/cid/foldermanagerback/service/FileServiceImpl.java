package com.cid.foldermanagerback.service;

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
    private final AccessHistoryRepository accessHistoryRepository;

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
}
