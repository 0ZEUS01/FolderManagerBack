package com.cid.foldermanagerback.mapper;

import com.cid.foldermanagerback.dto.FolderDTO;
import com.cid.foldermanagerback.dto.PermissionDTO;
import com.cid.foldermanagerback.model.File;
import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.PermissionResult;
import org.springframework.stereotype.Component;

import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Mapper for converting between Folder entity and FolderDTO
 */
@Component
public class FolderMapper {

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ISO_DATE_TIME;

    /**
     * Convert Folder entity to FolderDTO
     */
    public FolderDTO toDTO(Folder folder, PermissionResult permissions) {
        if (folder == null) {
            return null;
        }

        FolderDTO dto = new FolderDTO();
        dto.setId(folder.getId());
        dto.setName(folder.getName());
        dto.setPinned(folder.isPinned());
        
        if (folder.getParentFolder() != null) {
            dto.setParentFolderId(folder.getParentFolder().getId());
        }
        
        // Convert nested objects to IDs for lightweight transfer
        if (folder.getSubFolders() != null) {
            List<Long> subFolderIds = folder.getSubFolders().stream()
                    .map(Folder::getId)
                    .collect(Collectors.toList());
            dto.setSubFolderIds(subFolderIds);
        } else {
            dto.setSubFolderIds(Collections.emptyList());
        }
        
        if (folder.getFiles() != null) {
            List<Long> fileIds = folder.getFiles().stream()
                    .map(File::getId)
                    .collect(Collectors.toList());
            dto.setFileIds(fileIds);
        } else {
            dto.setFileIds(Collections.emptyList());
        }
        
        // Map Spring Audit fields
        if (folder.getCreatedDate() != null) {
            dto.setCreatedAt(folder.getCreatedDate().format(DATE_FORMATTER));
        }
        
        if (folder.getLastModifiedDate() != null) {
            dto.setUpdatedAt(folder.getLastModifiedDate().format(DATE_FORMATTER));
        }
        
        // Set permissions
        if (permissions != null) {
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
     * Convert FolderDTO to Folder entity
     * This is a partial conversion suitable for creation/update operations
     * It does not handle relationships which should be managed by the service layer
     */
    public Folder toEntity(FolderDTO dto) {
        if (dto == null) {
            return null;
        }

        Folder folder = new Folder();
        folder.setId(dto.getId());
        folder.setName(dto.getName());
        folder.setPinned(dto.isPinned());
        
        // Parent folder, subfolders and files should be set by the service layer
        return folder;
    }
}
