package com.cid.foldermanagerback.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * DTO for shapefile metadata
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ShapefileMetadataDTO {
    private String name;
    private String description;
    private String geometryType;
    private String projectionInfo;
    private BoundsDTO bounds;
    private Integer layerCount;
    private List<String> attributeFields;
    private Integer featureCount; // Number of features in the shapefile
    
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BoundsDTO {
        private Double north;
        private Double south;
        private Double east;
        private Double west;
    }
} 