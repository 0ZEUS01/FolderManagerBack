package com.cid.foldermanagerback.repository;

import com.cid.foldermanagerback.model.FolderPosition;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FolderPositionRepository extends JpaRepository<FolderPosition, Long> {

    /**
     * Find position by folder ID and user ID
     */
    Optional<FolderPosition> findByFolderIdAndUserId(Long folderId, Long userId);

    /**
     * Find all positions for folders with a specific parent
     */
    @Query("SELECT fp FROM FolderPosition fp WHERE fp.parentId = :parentId AND fp.userId = :userId ORDER BY fp.position ASC")
    List<FolderPosition> findByParentIdAndUserIdOrderByPositionAsc(@Param("parentId") Long parentId, @Param("userId") Long userId);

    /**
     * Find all positions for root folders (null parent)
     */
    @Query("SELECT fp FROM FolderPosition fp WHERE fp.parentId IS NULL AND fp.userId = :userId ORDER BY fp.position ASC")
    List<FolderPosition> findRootPositionsByUserIdOrderByPositionAsc(@Param("userId") Long userId);

    /**
     * Delete all positions for a folder
     */
    void deleteByFolderId(Long folderId);

    /**
     * Delete all positions for folders with a specific parent
     */
    void deleteByParentId(Long parentId);
} 