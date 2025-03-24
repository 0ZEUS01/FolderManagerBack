package com.cid.foldermanagerback.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Data Transfer Object for Folder
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class FolderDTO {
    private Long id;
    private String name;
    private Long parentFolderId;
    private List<Long> subFolderIds;
    private List<Long> fileIds;
    private PermissionDTO permissions;
    private String createdAt;
    private String updatedAt;
    private boolean pinned;
}
