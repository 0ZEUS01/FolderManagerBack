package com.cid.foldermanagerback.repository;

import com.cid.foldermanagerback.model.AccessHistory;
import com.cid.foldermanagerback.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AccessHistoryRepository extends JpaRepository<AccessHistory, Long> {
    
    @Query("SELECT ah FROM AccessHistory ah WHERE ah.user = ?1 ORDER BY ah.accessTime DESC")
    List<AccessHistory> findRecentAccessByUser(User user);
    
    @Query("SELECT ah FROM AccessHistory ah WHERE ah.user = ?1 AND ah.folder IS NOT NULL ORDER BY ah.accessTime DESC")
    List<AccessHistory> findRecentFolderAccessByUser(User user);
    
    @Query("SELECT ah FROM AccessHistory ah WHERE ah.user = ?1 AND ah.file IS NOT NULL ORDER BY ah.accessTime DESC")
    List<AccessHistory> findRecentFileAccessByUser(User user);
} 