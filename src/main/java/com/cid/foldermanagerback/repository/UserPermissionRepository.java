package com.cid.foldermanagerback.repository;

import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.model.UserPermission;
import com.cid.foldermanagerback.model.UserPermissionId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserPermissionRepository extends JpaRepository<UserPermission, UserPermissionId> {
    Optional<UserPermission> findByUserAndRootFolder(User user, Folder folder);
    List<UserPermission> findAllByRootFolder(Folder folder);
}
