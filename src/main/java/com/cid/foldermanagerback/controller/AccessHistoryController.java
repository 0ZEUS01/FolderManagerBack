package com.cid.foldermanagerback.controller;

import com.cid.foldermanagerback.dto.RecentAccessDTO;
import com.cid.foldermanagerback.model.AccessHistory;
import com.cid.foldermanagerback.model.File;
import com.cid.foldermanagerback.model.Folder;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.repository.FileRepository;
import com.cid.foldermanagerback.repository.FolderRepository;
import com.cid.foldermanagerback.repository.UserRepository;
import com.cid.foldermanagerback.service.AccessHistoryService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/access-history")
@CrossOrigin(origins = "http://localhost:4200", allowCredentials = "true") // Updated to allow credentials
public class AccessHistoryController {

    private final AccessHistoryService accessHistoryService;
    private final UserRepository userRepository;
    private final FolderRepository folderRepository;
    private final FileRepository fileRepository;

    public AccessHistoryController(
            AccessHistoryService accessHistoryService,
            UserRepository userRepository,
            FolderRepository folderRepository,
            FileRepository fileRepository) {
        this.accessHistoryService = accessHistoryService;
        this.userRepository = userRepository;
        this.folderRepository = folderRepository;
        this.fileRepository = fileRepository;
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new SecurityException("User not found"));
    }

    @GetMapping("/recent")
    public ResponseEntity<List<RecentAccessDTO>> getRecentAccess(@RequestParam(defaultValue = "10") int limit) {
        User currentUser = getCurrentUser();
        List<AccessHistory> history = accessHistoryService.getRecentAccess(currentUser, limit);
        
        List<RecentAccessDTO> dtos = history.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/recent/folders")
    public ResponseEntity<List<RecentAccessDTO>> getRecentFolders(@RequestParam(defaultValue = "5") int limit) {
        User currentUser = getCurrentUser();
        List<AccessHistory> history = accessHistoryService.getRecentFolderAccess(currentUser, limit);
        
        List<RecentAccessDTO> dtos = history.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/recent/files")
    public ResponseEntity<List<RecentAccessDTO>> getRecentFiles(@RequestParam(defaultValue = "5") int limit) {
        User currentUser = getCurrentUser();
        List<AccessHistory> history = accessHistoryService.getRecentFileAccess(currentUser, limit);
        
        List<RecentAccessDTO> dtos = history.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(dtos);
    }

    @PostMapping("/folder/{folderId}")
    public ResponseEntity<Void> recordFolderAccess(@PathVariable Long folderId) {
        User currentUser = getCurrentUser();
        Folder folder = folderRepository.findById(folderId)
                .orElseThrow(() -> new IllegalArgumentException("Folder not found"));
        
        accessHistoryService.recordFolderAccess(currentUser, folder);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/file/{fileId}")
    public ResponseEntity<Void> recordFileAccess(
            @PathVariable Long fileId,
            @RequestBody Map<String, String> body) {
        User currentUser = getCurrentUser();
        File file = fileRepository.findById(fileId)
                .orElseThrow(() -> new IllegalArgumentException("File not found"));
        
        AccessHistory.AccessType accessType = AccessHistory.AccessType.valueOf(body.get("accessType"));
        accessHistoryService.recordFileAccess(currentUser, file, accessType);
        return ResponseEntity.ok().build();
    }

    private RecentAccessDTO convertToDTO(AccessHistory history) {
        RecentAccessDTO dto = new RecentAccessDTO();
        dto.setId(history.getId());
        dto.setAccessTime(history.getAccessTime());
        dto.setAccessType(history.getAccessType().name());
        
        if (history.getFolder() != null) {
            dto.setType("FOLDER");
            dto.setName(history.getFolder().getName());
            dto.setItemId(history.getFolder().getId());
        } else if (history.getFile() != null) {
            dto.setType("FILE");
            dto.setName(history.getFile().getName());
            dto.setItemId(history.getFile().getId());
        }
        
        return dto;
    }
} 