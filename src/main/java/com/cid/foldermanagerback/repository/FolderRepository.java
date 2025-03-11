package com.cid.foldermanagerback.repository;

import com.cid.foldermanagerback.model.Folder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface FolderRepository extends JpaRepository<Folder, Long> {
    // add query methods, e.g., to find a folder by name
}
