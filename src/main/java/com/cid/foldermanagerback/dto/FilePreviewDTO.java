package com.cid.foldermanagerback.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * DTO for file preview metadata
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FilePreviewDTO {
    private Long id;
    private String name;
    private Long size;
    private String type;
    private Boolean previewAvailable;
    private String previewType;
    private String url;
    private String thumbnailUrl;
} 