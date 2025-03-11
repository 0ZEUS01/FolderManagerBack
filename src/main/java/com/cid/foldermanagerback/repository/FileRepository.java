package com.cid.foldermanagerback.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.io.FilePermission;

@Repository
public interface FileRepository extends JpaRepository<FilePermission, Long> {
}
