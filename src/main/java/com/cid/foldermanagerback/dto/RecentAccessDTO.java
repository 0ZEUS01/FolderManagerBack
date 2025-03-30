package com.cid.foldermanagerback.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * DTO for recent access history information
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RecentAccessDTO {
    private Long id;
    private String name;
    private String type; // "FOLDER" or "FILE"
    private LocalDateTime accessTime;
    private String accessType;
    private Long itemId; // ID of the folder or file
} 