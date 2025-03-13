package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.model.AccessHistory;
import com.cid.foldermanagerback.model.File;
import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.repository.AccessHistoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class AccessHistoryServiceImpl implements AccessHistoryService {

    private final AccessHistoryRepository accessHistoryRepository;
    private static final int DEFAULT_LIMIT = 10;

    public AccessHistoryServiceImpl(AccessHistoryRepository accessHistoryRepository) {
        this.accessHistoryRepository = accessHistoryRepository;
    }

    @Override
    @Transactional
    public void recordFolderAccess(User user, Folder folder) {
        AccessHistory history = new AccessHistory();
        history.setUser(user);
        history.setFolder(folder);
        history.setAccessTime(LocalDateTime.now());
        history.setAccessType(AccessHistory.AccessType.FOLDER_OPEN);
        AccessHistory saved = accessHistoryRepository.save(history);
        
        // Delete old access records for this folder
        accessHistoryRepository.deleteOldFolderAccess(user.getId(), folder.getId(), saved.getId());
    }

    @Override
    @Transactional
    public void recordFileAccess(User user, File file, AccessHistory.AccessType accessType) {
        AccessHistory history = new AccessHistory();
        history.setUser(user);
        history.setFile(file);
        history.setAccessTime(LocalDateTime.now());
        history.setAccessType(accessType);
        AccessHistory saved = accessHistoryRepository.save(history);
        
        // Delete old access records for this file
        accessHistoryRepository.deleteOldFileAccess(user.getId(), file.getId(), saved.getId());
    }

    @Override
    @Transactional(readOnly = true)
    public List<AccessHistory> getRecentAccess(User user, int limit) {
        List<AccessHistory> allAccess = accessHistoryRepository.findRecentAccessByUser(user.getId());
        return allAccess.subList(0, Math.min(limit, allAccess.size()));
    }

    @Override
    @Transactional(readOnly = true)
    public List<AccessHistory> getRecentFolderAccess(User user, int limit) {
        List<AccessHistory> folderAccess = accessHistoryRepository.findRecentFolderAccessByUser(user.getId());
        return folderAccess.subList(0, Math.min(limit, folderAccess.size()));
    }

    @Override
    @Transactional(readOnly = true)
    public List<AccessHistory> getRecentFileAccess(User user, int limit) {
        List<AccessHistory> fileAccess = accessHistoryRepository.findRecentFileAccessByUser(user.getId());
        return fileAccess.subList(0, Math.min(limit, fileAccess.size()));
    }

    @Transactional
    public void cleanupOldAccessHistory(User user) {
        accessHistoryRepository.deleteOldAccessHistory(user.getId());
    }
} 