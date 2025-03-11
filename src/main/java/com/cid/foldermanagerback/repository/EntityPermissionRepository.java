package com.cid.foldermanagerback.repository;

import com.cid.foldermanagerback.model.Entity;
import com.cid.foldermanagerback.model.EntityPermission;
import com.cid.foldermanagerback.model.EntityPermissionId;
import com.cid.foldermanagerback.model.Folder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EntityPermissionRepository extends JpaRepository<EntityPermission, EntityPermissionId> {
    Optional<EntityPermission> findByEntityAndRootFolder(Entity entity, Folder folder);
    List<EntityPermission> findAllByRootFolder(Folder folder);
}
