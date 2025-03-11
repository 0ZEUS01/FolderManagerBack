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
    private boolean canCreate;
    private boolean canRead;
    private boolean canUpdate;
    private boolean canDelete;
    private boolean isUserSpecific;
}
