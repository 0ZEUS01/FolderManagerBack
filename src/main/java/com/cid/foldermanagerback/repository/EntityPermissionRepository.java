package com.cid.foldermanagerback.repository;

import com.cid.foldermanagerback.model.EntityPermission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface EntityPermissionRepository extends JpaRepository<EntityPermission, Long> {
}
