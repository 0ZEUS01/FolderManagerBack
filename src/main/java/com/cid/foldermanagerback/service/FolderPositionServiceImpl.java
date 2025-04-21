package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.model.FolderPosition;
import com.cid.foldermanagerback.repository.FolderPositionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class FolderPositionServiceImpl implements FolderPositionService {

    private final FolderPositionRepository folderPositionRepository;

    @Autowired
    public FolderPositionServiceImpl(FolderPositionRepository folderPositionRepository) {
        this.folderPositionRepository = folderPositionRepository;
    }

    @Override
    @Transactional
    public FolderPosition saveFolderPosition(Long folderId, int position, Long parentId, Long userId) {
        // Check if position already exists for this folder and user
        Optional<FolderPosition> existingPosition = folderPositionRepository.findByFolderIdAndUserId(folderId, userId);
        
        FolderPosition folderPosition;
        if (existingPosition.isPresent()) {
            // Update existing position
            folderPosition = existingPosition.get();
            folderPosition.setPosition(position);
            folderPosition.setParentId(parentId);
            folderPosition.updateLastModified();
        } else {
            // Create new position
            folderPosition = new FolderPosition(folderId, parentId, position, userId);
        }
        
        return folderPositionRepository.save(folderPosition);
    }

    @Override
    @Transactional(readOnly = true)
    public List<FolderPosition> getFolderPositions(Long parentId, Long userId) {
        if (parentId == null) {
            return folderPositionRepository.findRootPositionsByUserIdOrderByPositionAsc(userId);
        } else {
            return folderPositionRepository.findByParentIdAndUserIdOrderByPositionAsc(parentId, userId);
        }
    }

    @Override
    @Transactional
    public void deleteFolderPosition(Long folderId) {
        folderPositionRepository.deleteByFolderId(folderId);
    }

    @Override
    @Transactional
    public void deleteAllByParent(Long parentId) {
        folderPositionRepository.deleteByParentId(parentId);
    }

    @Override
    public void moveFolder(Long folderId, Long newParentId, Long userId) {

    }
} 