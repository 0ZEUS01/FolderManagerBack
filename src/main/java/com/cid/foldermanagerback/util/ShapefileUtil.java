package com.cid.foldermanagerback.util;

import org.geotools.data.shapefile.ShapefileDataStore;
import org.geotools.data.simple.SimpleFeatureCollection;
import org.geotools.data.simple.SimpleFeatureIterator;
import org.geotools.data.simple.SimpleFeatureSource;
import org.geotools.geometry.jts.ReferencedEnvelope;
import org.geotools.referencing.CRS;
import org.opengis.feature.simple.SimpleFeature;
import org.opengis.feature.simple.SimpleFeatureType;
import org.opengis.feature.type.AttributeDescriptor;
import org.opengis.feature.type.GeometryDescriptor;
import org.opengis.referencing.crs.CoordinateReferenceSystem;
import org.locationtech.jts.geom.Geometry;
import org.locationtech.jts.geom.Point;
import org.locationtech.jts.geom.Polygon;
import org.locationtech.jts.geom.MultiPolygon;
import org.locationtech.jts.geom.LineString;
import org.locationtech.jts.geom.MultiLineString;

import java.io.IOException;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Utility class for shapefile operations using GeoTools
 */
public class ShapefileUtil {

    /**
     * Convert a shapefile to GeoJSON format
     * 
     * @param shapefileUrl URL to the shapefile
     * @return Map containing GeoJSON data
     * @throws IOException if there is an error reading the shapefile
     */
    public static Map<String, Object> shapefileToGeoJson(URL shapefileUrl) throws IOException {
        ShapefileDataStore dataStore = new ShapefileDataStore(shapefileUrl);
        
        try {
            // Try to set charset
            try {
                dataStore.setCharset(StandardCharsets.UTF_8);
            } catch (Exception e) {
                System.out.println("Could not set charset for shapefile: " + e.getMessage());
            }
            
            // Get type name and feature source
            String typeName = dataStore.getTypeNames()[0];
            SimpleFeatureSource featureSource = dataStore.getFeatureSource(typeName);
            SimpleFeatureCollection featureCollection = featureSource.getFeatures();
            
            // Create GeoJSON structure
            Map<String, Object> geoJson = new HashMap<>();
            geoJson.put("type", "FeatureCollection");
            
            List<Map<String, Object>> features = new ArrayList<>();
            
            // Process each feature
            try (SimpleFeatureIterator iterator = featureCollection.features()) {
                int featureCount = 0;
                int maxFeatures = 1000; // Limit to 1000 features to prevent memory overflow
                
                System.out.println("Starting to process shapefile features (limit: " + maxFeatures + ")");
                
                while (iterator.hasNext() && featureCount < maxFeatures) {
                    try {
                        SimpleFeature feature = iterator.next();
                        Map<String, Object> featureJson = convertFeatureToGeoJson(feature);
                        features.add(featureJson);
                        featureCount++;
                        
                        // Add progress logging
                        if (featureCount % 100 == 0) {
                            System.out.println("Processed " + featureCount + " features");
                        }
                    } catch (Exception e) {
                        System.err.println("Error processing feature: " + e.getMessage());
                        // Continue to the next feature
                    }
                }
                
                // Check if we hit the limit and add metadata about it
                if (featureCount >= maxFeatures && iterator.hasNext()) {
                    System.out.println("Reached maximum feature limit (" + maxFeatures + "). " +
                                    "Some features were not processed.");
                    
                    // Add a property to indicate we limited the features
                    Map<String, Object> metadata = new HashMap<>();
                    metadata.put("limitReached", true);
                    metadata.put("totalFeatures", featureCollection.size());
                    metadata.put("processedFeatures", featureCount);
                    geoJson.put("metadata", metadata);
                }
                
                System.out.println("Processed " + featureCount + " features from shapefile");
            }
            
            geoJson.put("features", features);
            
            return geoJson;
        } finally {
            dataStore.dispose();
        }
    }
    
    /**
     * Convert a single feature to GeoJSON
     */
    private static Map<String, Object> convertFeatureToGeoJson(SimpleFeature feature) {
        Map<String, Object> featureJson = new HashMap<>();
        featureJson.put("type", "Feature");
        
        try {
            // Process geometry
            Object geomObj = feature.getDefaultGeometry();
            Geometry geometry = geomObj instanceof Geometry ? (Geometry) geomObj : null;
            
            if (geometry != null) {
                Map<String, Object> geometryJson = new HashMap<>();
                
                // Handle different geometry types
                try {
                    if (geometry instanceof Point) {
                        Point point = (Point) geometry;
                        geometryJson.put("type", "Point");
                        geometryJson.put("coordinates", new double[] {point.getX(), point.getY()});
                    } else if (geometry instanceof Polygon) {
                        Polygon polygon = (Polygon) geometry;
                        geometryJson.put("type", "Polygon");
                        
                        // Extract coordinates from the polygon
                        Object polygonCoords = extractPolygonCoordinates(polygon);
                        geometryJson.put("coordinates", polygonCoords);
                    } else if (geometry instanceof MultiPolygon) {
                        MultiPolygon multiPolygon = (MultiPolygon) geometry;
                        geometryJson.put("type", "MultiPolygon");
                        
                        // Extract coordinates from the MultiPolygon
                        Object multiPolygonCoords = extractMultiPolygonCoordinates(multiPolygon);
                        geometryJson.put("coordinates", multiPolygonCoords);
                    } else if (geometry instanceof LineString) {
                        LineString lineString = (LineString) geometry;
                        geometryJson.put("type", "LineString");
                        
                        // Extract coordinates from the LineString
                        Object lineCoords = extractLineStringCoordinates(lineString);
                        geometryJson.put("coordinates", lineCoords);
                    } else if (geometry instanceof MultiLineString) {
                        MultiLineString multiLineString = (MultiLineString) geometry;
                        geometryJson.put("type", "MultiLineString");
                        
                        // Extract coordinates from the MultiLineString
                        Object multiLineCoords = extractMultiLineStringCoordinates(multiLineString);
                        geometryJson.put("coordinates", multiLineCoords);
                    } else {
                        // Generic fallback
                        System.out.println("Unsupported geometry type: " + geometry.getGeometryType());
                        geometryJson.put("type", "Point");
                        geometryJson.put("coordinates", new double[] {0, 0});
                    }
                } catch (Exception e) {
                    System.err.println("Error converting geometry: " + e.getMessage());
                    e.printStackTrace();
                    
                    // Fallback to a point
                    geometryJson.put("type", "Point");
                    geometryJson.put("coordinates", new double[] {0, 0});
                }
                
                featureJson.put("geometry", geometryJson);
            } else {
                // Create a placeholder geometry for null geometries
                Map<String, Object> geometryJson = new HashMap<>();
                geometryJson.put("type", "Point");
                geometryJson.put("coordinates", new double[] {0, 0});
                featureJson.put("geometry", geometryJson);
            }
            
            // Process attributes
            Map<String, Object> properties = new HashMap<>();
            for (AttributeDescriptor attr : feature.getFeatureType().getAttributeDescriptors()) {
                try {
                    String name = attr.getLocalName();
                    Object value = feature.getAttribute(name);
                    
                    // Skip geometry attributes
                    if (value instanceof Geometry) {
                        continue;
                    }
                    
                    // Handle null values 
                    if (value == null) {
                        properties.put(name, "");
                    } else {
                        properties.put(name, value);
                    }
                } catch (Exception e) {
                    System.err.println("Error processing attribute: " + e.getMessage());
                }
            }
            
            featureJson.put("properties", properties);
            return featureJson;
        } catch (Exception e) {
            System.err.println("Error converting feature to GeoJSON: " + e.getMessage());
            e.printStackTrace();
            
            // Create a fallback feature as a point with an error message
            Map<String, Object> fallbackFeature = new HashMap<>();
            fallbackFeature.put("type", "Feature");
            
            Map<String, Object> geometry = new HashMap<>();
            geometry.put("type", "Point");
            geometry.put("coordinates", new double[] {0, 0});
            
            Map<String, Object> properties = new HashMap<>();
            properties.put("error", "Failed to convert feature: " + e.getMessage());
            
            fallbackFeature.put("geometry", geometry);
            fallbackFeature.put("properties", properties);
            
            return fallbackFeature;
        }
    }
    
    /**
     * Get metadata from a shapefile
     */
    public static Map<String, Object> getShapefileMetadata(URL shapefileUrl) throws IOException {
        ShapefileDataStore dataStore = new ShapefileDataStore(shapefileUrl);
        
        try {
            // Try to set charset
            try {
                dataStore.setCharset(StandardCharsets.UTF_8);
            } catch (Exception e) {
                System.out.println("Could not set charset for shapefile: " + e.getMessage());
            }
            
            String typeName = dataStore.getTypeNames()[0];
            SimpleFeatureSource featureSource = dataStore.getFeatureSource(typeName);
            SimpleFeatureCollection features = featureSource.getFeatures();
            SimpleFeatureType schema = featureSource.getSchema();
            
            Map<String, Object> metadata = new HashMap<>();
            
            // Get geometry type
            GeometryDescriptor geomDesc = schema.getGeometryDescriptor();
            String geometryType = geomDesc != null ? geomDesc.getType().getBinding().getSimpleName() : "Unknown";
            metadata.put("geometryType", geometryType);
            
            // Get CRS information
            CoordinateReferenceSystem crs = schema.getCoordinateReferenceSystem();
            String projectionInfo = crs != null ? CRS.toSRS(crs) : "Unknown";
            metadata.put("projectionInfo", projectionInfo);
            
            // Get bounds
            ReferencedEnvelope bounds = featureSource.getBounds();
            Map<String, Double> boundsMap = new HashMap<>();
            boundsMap.put("north", bounds.getMaxY());
            boundsMap.put("south", bounds.getMinY());
            boundsMap.put("east", bounds.getMaxX());
            boundsMap.put("west", bounds.getMinX());
            metadata.put("bounds", boundsMap);
            
            // Get attribute fields
            List<String> attributeFields = new ArrayList<>();
            for (AttributeDescriptor attr : schema.getAttributeDescriptors()) {
                String name = attr.getLocalName();
                if (!(attr instanceof GeometryDescriptor)) {
                    attributeFields.add(name);
                }
            }
            metadata.put("attributeFields", attributeFields);
            
            // Get feature count
            int featureCount = features.size();
            metadata.put("featureCount", featureCount);
            
            return metadata;
        } finally {
            dataStore.dispose();
        }
    }
    
    /**
     * Extract coordinates from a LineString
     */
    private static Object extractLineStringCoordinates(LineString lineString) {
        if (lineString == null) {
            return new double[][] {{0, 0}};
        }
        
        try {
            List<double[]> coordinates = new ArrayList<>();
            for (int i = 0; i < lineString.getNumPoints(); i++) {
                Point point = lineString.getPointN(i);
                if (point != null) {
                    coordinates.add(new double[] {point.getX(), point.getY()});
                }
            }
            
            if (coordinates.isEmpty()) {
                coordinates.add(new double[] {0, 0});
            }
            
            return coordinates;
        } catch (Exception e) {
            System.err.println("Error extracting LineString coordinates: " + e.getMessage());
            return new double[][] {{0, 0}};
        }
    }
    
    /**
     * Extract coordinates from a MultiLineString
     */
    private static Object extractMultiLineStringCoordinates(MultiLineString multiLineString) {
        if (multiLineString == null) {
            return new double[][][] {{{0, 0}}};
        }
        
        try {
            List<Object> coordinates = new ArrayList<>();
            for (int i = 0; i < multiLineString.getNumGeometries(); i++) {
                try {
                    LineString lineString = (LineString) multiLineString.getGeometryN(i);
                    if (lineString != null) {
                        coordinates.add(extractLineStringCoordinates(lineString));
                    }
                } catch (Exception e) {
                    System.err.println("Error extracting geometry at index " + i + ": " + e.getMessage());
                }
            }
            
            if (coordinates.isEmpty()) {
                coordinates.add(new double[][] {{0, 0}});
            }
            
            return coordinates;
        } catch (Exception e) {
            System.err.println("Error extracting MultiLineString coordinates: " + e.getMessage());
            return new double[][][] {{{0, 0}}};
        }
    }
    
    /**
     * Extract coordinates from a Polygon
     * GeoJSON format for Polygon: [ exterior_ring, interior_ring1, interior_ring2, ... ]
     */
    private static Object extractPolygonCoordinates(Polygon polygon) {
        if (polygon == null) {
            return new double[][][] {{{0, 0}}};
        }
        
        try {
            List<Object> coordinates = new ArrayList<>();
            
            // Add exterior ring
            try {
                LineString exteriorRing = polygon.getExteriorRing();
                if (exteriorRing != null) {
                    coordinates.add(extractLineStringCoordinates(exteriorRing));
                }
            } catch (Exception e) {
                System.err.println("Error extracting exterior ring: " + e.getMessage());
                coordinates.add(new double[][] {{0, 0}});
            }
            
            // Add all interior rings (holes)
            try {
                for (int i = 0; i < polygon.getNumInteriorRing(); i++) {
                    try {
                        LineString interiorRing = polygon.getInteriorRingN(i);
                        if (interiorRing != null) {
                            coordinates.add(extractLineStringCoordinates(interiorRing));
                        }
                    } catch (Exception e) {
                        System.err.println("Error extracting interior ring at index " + i + ": " + e.getMessage());
                    }
                }
            } catch (Exception e) {
                System.err.println("Error processing interior rings: " + e.getMessage());
            }
            
            if (coordinates.isEmpty()) {
                coordinates.add(new double[][] {{0, 0}});
            }
            
            return coordinates;
        } catch (Exception e) {
            System.err.println("Error extracting Polygon coordinates: " + e.getMessage());
            return new double[][][] {{{0, 0}}};
        }
    }
    
    /**
     * Extract coordinates from a MultiPolygon
     * GeoJSON format for MultiPolygon: [ polygon1, polygon2, ... ]
     */
    private static Object extractMultiPolygonCoordinates(MultiPolygon multiPolygon) {
        if (multiPolygon == null) {
            return new double[][][][] {{{{0, 0}}}};
        }
        
        try {
            List<Object> coordinates = new ArrayList<>();
            
            int limit = Math.min(multiPolygon.getNumGeometries(), 1000); // Limit to 1000 polygons to avoid memory issues
            System.out.println("Processing MultiPolygon with " + multiPolygon.getNumGeometries() + 
                              " geometries (limiting to " + limit + ")");
            
            for (int i = 0; i < limit; i++) {
                try {
                    Polygon polygon = (Polygon) multiPolygon.getGeometryN(i);
                    if (polygon != null) {
                        coordinates.add(extractPolygonCoordinates(polygon));
                    }
                } catch (Exception e) {
                    System.err.println("Error extracting polygon at index " + i + ": " + e.getMessage());
                }
                
                // Add periodic progress logging
                if (i > 0 && i % 100 == 0) {
                    System.out.println("Processed " + i + " polygons so far");
                }
            }
            
            if (coordinates.isEmpty()) {
                coordinates.add(new double[][][] {{{0, 0}}});
            }
            
            return coordinates;
        } catch (Exception e) {
            System.err.println("Error extracting MultiPolygon coordinates: " + e.getMessage());
            return new double[][][][] {{{{0, 0}}}};
        }
    }
} 