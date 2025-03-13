package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.model.AccessHistory;
import com.cid.foldermanagerback.model.File;
import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.User;

import java.util.List;

public interface AccessHistoryService {
    void recordFolderAccess(User user, Folder folder);
    void recordFileAccess(User user, File file, AccessHistory.AccessType accessType);
    List<AccessHistory> getRecentAccess(User user, int limit);
    List<AccessHistory> getRecentFolderAccess(User user, int limit);
    List<AccessHistory> getRecentFileAccess(User user, int limit);
} 