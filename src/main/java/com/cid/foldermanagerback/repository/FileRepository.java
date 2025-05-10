package com.cid.foldermanagerback.repository;

import com.cid.foldermanagerback.model.File;
import com.cid.foldermanagerback.model.Folder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FileRepository extends JpaRepository<File, Long> {
    List<File> findByParentFolder(Folder folder);
    List<File> findByParentFolderIsNull();
    Optional<File> findByNameAndParentFolder(String name, Folder parentFolder);
    Optional<File> findByNameAndParentFolderIsNull(String name);
}
