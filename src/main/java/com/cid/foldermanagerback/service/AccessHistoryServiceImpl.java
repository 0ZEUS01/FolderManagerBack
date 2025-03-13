package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.model.AccessHistory;
import com.cid.foldermanagerback.model.File;
import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.repository.AccessHistoryRepository;
import org.springframework.stereotype.Service;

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
    public void recordFolderAccess(User user, Folder folder) {
        AccessHistory history = new AccessHistory();
        history.setUser(user);
        history.setFolder(folder);
        history.setAccessTime(LocalDateTime.now());
        history.setAccessType(AccessHistory.AccessType.FOLDER_OPEN);
        accessHistoryRepository.save(history);
    }

    @Override
    public void recordFileAccess(User user, File file, AccessHistory.AccessType accessType) {
        AccessHistory history = new AccessHistory();
        history.setUser(user);
        history.setFile(file);
        history.setAccessTime(LocalDateTime.now());
        history.setAccessType(accessType);
        accessHistoryRepository.save(history);
    }

    @Override
    public List<AccessHistory> getRecentAccess(User user, int limit) {
        List<AccessHistory> allAccess = accessHistoryRepository.findRecentAccessByUser(user);
        return allAccess.subList(0, Math.min(limit, allAccess.size()));
    }

    @Override
    public List<AccessHistory> getRecentFolderAccess(User user, int limit) {
        List<AccessHistory> folderAccess = accessHistoryRepository.findRecentFolderAccessByUser(user);
        return folderAccess.subList(0, Math.min(limit, folderAccess.size()));
    }

    @Override
    public List<AccessHistory> getRecentFileAccess(User user, int limit) {
        List<AccessHistory> fileAccess = accessHistoryRepository.findRecentFileAccessByUser(user);
        return fileAccess.subList(0, Math.min(limit, fileAccess.size()));
    }
} 