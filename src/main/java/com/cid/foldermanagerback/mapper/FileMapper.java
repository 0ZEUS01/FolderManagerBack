package com.cid.foldermanagerback.mapper;

import com.cid.foldermanagerback.dto.FileDTO;
import com.cid.foldermanagerback.dto.PermissionDTO;
import com.cid.foldermanagerback.model.File;
import com.cid.foldermanagerback.model.PermissionResult;
import org.springframework.stereotype.Component;

import java.nio.file.Files;
import java.nio.file.Paths;
import java.time.format.DateTimeFormatter;

/**
 * Mapper for converting between File entity and FileDTO
 */
@Component
public class FileMapper {

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ISO_DATE_TIME;

    /**
     * Convert File entity to FileDTO
     */
    public FileDTO toDTO(File file) {
        if (file == null) {
            return null;
        }

        FileDTO dto = new FileDTO();
        dto.setId(file.getId());
        dto.setName(file.getName());
        
        if (file.getParentFolder() != null) {
            dto.setParentFolderId(file.getParentFolder().getId());
        }
        
        // Try to determine content type and size from physical file
        try {
            java.nio.file.Path path = Paths.get(file.getPath());
            dto.setSize(Files.size(path));
            dto.setContentType(file.getContentType() != null ? 
                file.getContentType() : Files.probeContentType(path));
        } catch (Exception e) {
            // If we can't get the file info, just leave these fields null/default
            dto.setSize(0);
            dto.setContentType("application/octet-stream");
        }
        
        // Map Spring Audit fields
        if (file.getCreatedDate() != null) {
            dto.setCreatedAt(file.getCreatedDate().format(DATE_FORMATTER));
        }
        
        if (file.getLastModifiedDate() != null) {
            dto.setUpdatedAt(file.getLastModifiedDate().format(DATE_FORMATTER));
        }
        
        return dto;
    }

    /**
     * Convert File entity to FileDTO with permissions
     */
    public FileDTO toDTO(File file, PermissionResult permissions) {
        FileDTO dto = toDTO(file);
        
        if (dto != null && permissions != null) {
            PermissionDTO permissionDTO = new PermissionDTO(
                permissions.isCanCreate(),
                permissions.isCanRead(),
                permissions.isCanUpdate(),
                permissions.isCanDelete(),
                permissions.isUserSpecific()
            );
            dto.setPermissions(permissionDTO);
        }
        
        return dto;
    }

    /**
     * Convert FileDTO to File entity
     * This is a partial conversion suitable for creation/update operations
     * It does not handle relationships which should be managed by the service layer
     */
    public File toEntity(FileDTO dto) {
        if (dto == null) {
            return null;
        }

        File file = new File();
        file.setId(dto.getId());
        file.setName(dto.getName());
        file.setContentType(dto.getContentType());
        
        // Parent folder and path should be set by the service layer
        return file;
    }
}
