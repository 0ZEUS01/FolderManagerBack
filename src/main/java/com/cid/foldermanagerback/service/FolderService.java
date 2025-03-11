package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.model.Folder;
import java.util.List;
import java.util.Optional;

public interface FolderService {
    Folder createFolder(Folder folder);
    Optional<Folder> getFolder(Long id);
    List<Folder> getAllFolders();
    Folder updateFolder(Folder folder);
    void deleteFolder(Long id);
}
