package com.cid.foldermanagerback.service;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

public interface FileStorageService {
    String storeFile(MultipartFile file, Long folderId);
    byte[] loadFileAsResource(String filePath);
    Resource getFileAsResource(String filePath);
    boolean deleteFile(String filePath);
}
