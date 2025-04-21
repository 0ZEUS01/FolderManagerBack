package com.cid.foldermanagerback.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Data Transfer Object for Permissions
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PermissionDTO {
    private Long userId;
    private Long entityId;
    private boolean canCreate;
    private boolean canRead;
    private boolean canUpdate;
    private boolean canDelete;
    private boolean isUserSpecific;

    public PermissionDTO(boolean canCreate, boolean canRead, boolean canUpdate, boolean canDelete, boolean isUserSpecific) {
        this.canCreate = canCreate;
        this.canRead = canRead;
        this.canUpdate = canUpdate;
        this.canDelete = canDelete;
        this.isUserSpecific = isUserSpecific;
    }
}
