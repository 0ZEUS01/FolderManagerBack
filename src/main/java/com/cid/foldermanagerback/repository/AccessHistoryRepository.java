package com.cid.foldermanagerback.repository;

import com.cid.foldermanagerback.model.AccessHistory;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.File;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public interface AccessHistoryRepository extends JpaRepository<AccessHistory, Long> {
    
    @Query(nativeQuery = true,
           value = "WITH RankedAccess AS (" +
                  "  SELECT *, " +
                  "    ROW_NUMBER() OVER (PARTITION BY CASE " +
                  "      WHEN folder_id IS NOT NULL THEN CONCAT('F', folder_id) " +
                  "      WHEN file_id IS NOT NULL THEN CONCAT('D', file_id) " +
                  "    END ORDER BY access_time DESC) as rn " +
                  "  FROM access_history " +
                  "  WHERE user_id = :userId" +
                  ") " +
                  "SELECT * FROM RankedAccess WHERE rn = 1 " +
                  "ORDER BY access_time DESC")
    List<AccessHistory> findRecentAccessByUser(@Param("userId") Long userId);
    
    @Query(nativeQuery = true,
           value = "WITH RankedAccess AS (" +
                  "  SELECT *, " +
                  "    ROW_NUMBER() OVER (PARTITION BY folder_id ORDER BY access_time DESC) as rn " +
                  "  FROM access_history " +
                  "  WHERE user_id = :userId AND folder_id IS NOT NULL" +
                  ") " +
                  "SELECT * FROM RankedAccess WHERE rn = 1 " +
                  "ORDER BY access_time DESC")
    List<AccessHistory> findRecentFolderAccessByUser(@Param("userId") Long userId);
    
    @Query(nativeQuery = true,
           value = "WITH RankedAccess AS (" +
                  "  SELECT *, " +
                  "    ROW_NUMBER() OVER (PARTITION BY file_id ORDER BY access_time DESC) as rn " +
                  "  FROM access_history " +
                  "  WHERE user_id = :userId AND file_id IS NOT NULL" +
                  ") " +
                  "SELECT * FROM RankedAccess WHERE rn = 1 " +
                  "ORDER BY access_time DESC")
    List<AccessHistory> findRecentFileAccessByUser(@Param("userId") Long userId);

    @Modifying
    @Query(nativeQuery = true,
           value = "DELETE FROM access_history " +
                  "WHERE id NOT IN (" +
                  "  SELECT id FROM (" +
                  "    SELECT id, ROW_NUMBER() OVER (PARTITION BY " +
                  "      CASE " +
                  "        WHEN folder_id IS NOT NULL THEN CONCAT('F', folder_id) " +
                  "        WHEN file_id IS NOT NULL THEN CONCAT('D', file_id) " +
                  "      END " +
                  "      ORDER BY access_time DESC" +
                  "    ) as rn " +
                  "    FROM access_history " +
                  "    WHERE user_id = :userId" +
                  "  ) ranked " +
                  "  WHERE rn = 1" +
                  ")")
    void deleteOldAccessHistory(@Param("userId") Long userId);

    @Modifying
    @Query(nativeQuery = true,
           value = "DELETE FROM access_history " +
                  "WHERE folder_id = :folderId " +
                  "AND user_id = :userId " +
                  "AND id != :latestId")
    void deleteOldFolderAccess(@Param("userId") Long userId, @Param("folderId") Long folderId, @Param("latestId") Long latestId);

    @Modifying
    @Query(nativeQuery = true,
           value = "DELETE FROM access_history " +
                  "WHERE file_id = :fileId " +
                  "AND user_id = :userId " +
                  "AND id != :latestId")
    void deleteOldFileAccess(@Param("userId") Long userId, @Param("fileId") Long fileId, @Param("latestId") Long latestId);

    @Modifying
    @Query("DELETE FROM AccessHistory ah WHERE ah.file = :file")
    void deleteByFile(@Param("file") File file);

    @Modifying
    @Query("DELETE FROM AccessHistory ah WHERE ah.folder = :folder")
    void deleteByFolder(@Param("folder") Folder folder);

    // Helper methods that accept User object and delegate to the native query methods
    default List<AccessHistory> findRecentAccessByUserObject(User user) {
        return findRecentAccessByUser(user.getId());
    }

    default List<AccessHistory> findRecentFolderAccessByUserObject(User user) {
        return findRecentFolderAccessByUser(user.getId());
    }

    default List<AccessHistory> findRecentFileAccessByUserObject(User user) {
        return findRecentFileAccessByUser(user.getId());
    }
    
    @Modifying
    @Transactional
    @Query("DELETE FROM AccessHistory a WHERE a.file.id = :fileId")
    void deleteByFileId(Long fileId);
} 