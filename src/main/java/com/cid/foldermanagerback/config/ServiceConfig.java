package com.cid.foldermanagerback.config;

import com.cid.foldermanagerback.model.FolderPosition;
import com.cid.foldermanagerback.repository.FolderPositionRepository;
import com.cid.foldermanagerback.service.FolderPositionService;
import com.cid.foldermanagerback.service.FolderPositionServiceImpl;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ServiceConfig {

    @Bean
    public FolderPositionService folderPositionService(FolderPositionRepository folderPositionRepository) {
        return new FolderPositionServiceImpl(folderPositionRepository);
    }
} 