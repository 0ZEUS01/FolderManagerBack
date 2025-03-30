package com.cid.foldermanagerback.service;

import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.List;
import com.cid.foldermanagerback.model.File;

public interface FileStorageService {
    String storeFile(MultipartFile file, Long folderId);
    byte[] loadFileAsResource(String filePath);
    Resource getFileAsResource(String filePath);
    boolean deleteFile(String filePath);
    
    /**
     * Creates a zip file containing all the provided files
     * 
     * @param files List of files to include in the zip
     * @param zipBaseName Base name for the zip file (without extension)
     * @return Resource pointing to the created zip file
     * @throws IOException If an I/O error occurs
     */
    Resource createZipFromFiles(List<File> files, String zipBaseName) throws IOException;
}
