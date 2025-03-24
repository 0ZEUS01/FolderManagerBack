package com.cid.foldermanagerback.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Data Transfer Object for File
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class FileDTO {
    private Long id;
    private String name;
    private Long parentFolderId;
    private String contentType;
    private long size;
    private PermissionDTO permissions;
    private String createdAt;
    private String updatedAt;
}
