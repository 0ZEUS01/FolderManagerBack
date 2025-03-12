package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.User;

import java.util.List;
import java.util.Optional;

public interface FolderService {
    Folder createFolder(Folder folder, User user);
    Optional<Folder> getFolder(Long id, User user);
    List<Folder> getAllFolders();
    List<Folder> getFoldersByParent(Long parentId, User user);
    List<Folder> getRootFolders(User user);
    Folder updateFolder(Folder folder, User user);
    boolean deleteFolder(Long id, User user);
    List<Folder> getFolderPath(Long folderId, User user);
}
