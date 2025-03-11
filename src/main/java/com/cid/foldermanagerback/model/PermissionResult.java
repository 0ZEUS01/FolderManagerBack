package com.cid.foldermanagerback.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Represents the permission results for a user on a specific folder
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PermissionResult {
    private boolean canCreate;
    private boolean canRead;
    private boolean canUpdate;
    private boolean canDelete;
    private boolean isUserSpecific; // true if from UserPermission, false if from EntityPermission
    
    public static PermissionResult denied() {
        return new PermissionResult(false, false, false, false, false);
    }
}
