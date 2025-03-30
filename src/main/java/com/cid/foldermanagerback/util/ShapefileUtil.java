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
import org.locationtech.jts.simplify.DouglasPeuckerSimplifier;

import java.io.IOException;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Utility class for shapefile operations using GeoTools
 * Enhanced with memory management for large files
 */
public class ShapefileUtil {
    // Constants for memory management
    private static final int MAX_FEATURES = 2000; // Maximum number of features to process
    private static final int MAX_POINTS_PER_GEOMETRY = 5000; // Maximum points in a single geometry
    private static final int SIMPLIFICATION_THRESHOLD = 1000; // Threshold to trigger geometry simplification
    private static final double TOLERANCE_FACTOR = 0.0001; // Simplification tolerance factor
    private static final long MEMORY_THRESHOLD = 200 * 1024 * 1024; // 200MB memory threshold

    /**
     * Convert a shapefile to GeoJSON format with progressive loading and memory management
     * 
     * @param shapefileUrl URL to the shapefile
     * @return Map containing GeoJSON data
     * @throws IOException if there is an error reading the shapefile
     */
    public static Map<String, Object> shapefileToGeoJson(URL shapefileUrl) throws IOException {
        System.out.println("Processing shapefile from URL: " + shapefileUrl);
        
        // Memory tracking
        Runtime runtime = Runtime.getRuntime();
        AtomicLong memoryUsageStart = new AtomicLong(runtime.totalMemory() - runtime.freeMemory());
        
        // Create GeoJSON structure
        Map<String, Object> geoJson = new HashMap<>();
        geoJson.put("type", "FeatureCollection");
        List<Map<String, Object>> features = new ArrayList<>();
        Map<String, Object> metadata = new HashMap<>();
        
        ShapefileDataStore dataStore = null;
        SimpleFeatureIterator iterator = null;
        
        try {
            long startTime = System.currentTimeMillis();
            System.out.println("Opening shapefile: " + shapefileUrl);
            
            // This can fail for very large files
            try {
                dataStore = new ShapefileDataStore(shapefileUrl);
                dataStore.setCharset(StandardCharsets.UTF_8);
            } catch (OutOfMemoryError e) {
                System.err.println("OUT OF MEMORY during ShapefileDataStore creation: " + e.getMessage());
                Map<String, Object> errorFeature = createErrorFeature("Memory limit exceeded opening shapefile");
                features.add(errorFeature);
                geoJson.put("features", features);
                metadata.put("error", "Memory limit exceeded");
                geoJson.put("metadata", metadata);
                return geoJson;
            } catch (Exception e) {
                System.err.println("ERROR opening shapefile: " + e.getClass().getName() + " - " + e.getMessage());
                Map<String, Object> errorFeature = createErrorFeature("Error opening shapefile: " + e.getMessage());
                features.add(errorFeature);
                geoJson.put("features", features);
                metadata.put("error", e.getMessage());
                geoJson.put("metadata", metadata);
                return geoJson;
            }
            
            try {
                // Get type name and feature source
                String typeName = dataStore.getTypeNames()[0];
                System.out.println("Shapefile type name: " + typeName);
                
                SimpleFeatureSource featureSource = dataStore.getFeatureSource(typeName);
                SimpleFeatureCollection featureCollection = featureSource.getFeatures();
                int totalFeatures = featureCollection.size();
                
                System.out.println("Total features in shapefile: " + totalFeatures);
                
                // Store metadata about the shapefile
                SimpleFeatureType schema = featureSource.getSchema();
                GeometryDescriptor geomDesc = schema.getGeometryDescriptor();
                String geometryType = geomDesc != null ? geomDesc.getType().getBinding().getSimpleName() : "Unknown";
                
                metadata.put("totalFeatures", totalFeatures);
                metadata.put("fileSize", "Large - Progressive Loading");
                metadata.put("geometryType", geometryType);
                
                // Start processing features
                System.out.println("Starting progressive feature processing (limit: " + MAX_FEATURES + ")");
                iterator = featureCollection.features();
                
                int featureCount = 0;
                int errorCount = 0;
                int processedFeatures = 0;
                
                // Process features progressively
                while (iterator.hasNext() && featureCount < MAX_FEATURES && errorCount < 10) {
                    // Check memory usage periodically
                    if (featureCount % 100 == 0) {
                        long currentMemory = runtime.totalMemory() - runtime.freeMemory();
                        long memoryUsed = currentMemory - memoryUsageStart.get();
                        System.out.println("Memory used after " + featureCount + " features: " + 
                                          (memoryUsed / (1024 * 1024)) + " MB");
                        
                        // Break if memory usage is too high
                        if (memoryUsed > MEMORY_THRESHOLD) {
                            System.out.println("Memory threshold exceeded! Stopping feature processing.");
                            metadata.put("memoryStopped", true);
                            metadata.put("memoryUsedMB", memoryUsed / (1024 * 1024));
                            break;
                        }
                    }
                    
                    try {
                        SimpleFeature feature = iterator.next();
                        processedFeatures++;
                        
                        // Skip NULL geometries
                        if (feature.getDefaultGeometry() == null) {
                            System.out.println("Skipping feature with NULL geometry");
                            continue;
                        }
                        
                        Map<String, Object> featureJson = convertFeatureToGeoJson(feature, featureCount);
                        if (featureJson != null) {
                            features.add(featureJson);
                            featureCount++;
                        }
                        
                        // Log progress for large shapefiles
                        if (processedFeatures % 100 == 0) {
                            System.out.println("Processed " + processedFeatures + " features");
                        }
                    } catch (OutOfMemoryError e) {
                        System.err.println("OUT OF MEMORY processing feature: " + e.getMessage());
                        errorCount++;
                        if (errorCount >= 10) {
                            metadata.put("stoppedReason", "Too many memory errors");
                            break;
                        }
                    } catch (Exception e) {
                        System.err.println("Error processing feature #" + processedFeatures + ": " + e.getMessage());
                        errorCount++;
                        if (errorCount >= 10) {
                            metadata.put("stoppedReason", "Too many errors");
                            break;
                        }
                    }
                }
                
                // If we processed no features successfully but there are features in the file
                if (featureCount == 0 && totalFeatures > 0) {
                    // Add a sample point to show something
                    Map<String, Object> sampleFeature = createErrorFeature(
                        "Could not process any features. File may be too complex or corrupted.");
                    features.add(sampleFeature);
                }
                
                // Update metadata
                long processingTime = System.currentTimeMillis() - startTime;
                metadata.put("processingTimeMs", processingTime);
                metadata.put("featuresProcessed", featureCount);
                metadata.put("featuresAttempted", processedFeatures);
                
                if (featureCount < totalFeatures) {
                    metadata.put("truncated", true);
                    metadata.put("truncatedReason", iterator.hasNext() ? "Size limit" : "End of file");
                }
                
                System.out.println("Finished processing " + featureCount + " features in " + 
                                 (processingTime / 1000) + " seconds");
            } catch (Exception e) {
                System.err.println("Error during shapefile processing: " + e.getMessage());
                e.printStackTrace();
                
                metadata.put("error", e.getMessage());
                
                // If no features were processed, add an error feature
                if (features.isEmpty()) {
                    Map<String, Object> errorFeature = createErrorFeature(
                        "Error processing shapefile: " + e.getMessage());
                    features.add(errorFeature);
                }
            }
        } catch (Throwable t) {
            // Catch any unexpected errors
            System.err.println("Unexpected error in shapefileToGeoJson: " + t.getMessage());
            t.printStackTrace();
            
            // If no features were processed, add an error feature
            if (features.isEmpty()) {
                Map<String, Object> errorFeature = createErrorFeature(
                    "Unexpected error: " + t.getMessage());
                features.add(errorFeature);
            }
            
            metadata.put("error", t.getMessage());
        } finally {
            // Clean up resources
            if (iterator != null) {
                try {
                    iterator.close();
                } catch (Exception e) {
                    System.err.println("Error closing iterator: " + e.getMessage());
                }
            }
            
            if (dataStore != null) {
                try {
                    dataStore.dispose();
                } catch (Exception e) {
                    System.err.println("Error disposing datastore: " + e.getMessage());
                }
            }
        }
        
        // Finalize the GeoJSON object
        geoJson.put("features", features);
        geoJson.put("metadata", metadata);
        
        // Final memory usage report
        long finalMemory = runtime.totalMemory() - runtime.freeMemory();
        long totalMemoryUsed = finalMemory - memoryUsageStart.get();
        System.out.println("Total memory used: " + (totalMemoryUsed / (1024 * 1024)) + " MB");
        
        return geoJson;
    }
    
    /**
     * Create a feature representing an error
     */
    private static Map<String, Object> createErrorFeature(String errorMessage) {
        Map<String, Object> feature = new HashMap<>();
        feature.put("type", "Feature");
        
        // Create point geometry at 0,0
        Map<String, Object> geometry = new HashMap<>();
        geometry.put("type", "Point");
        geometry.put("coordinates", new double[] {0, 0});
        
        // Properties with error message
        Map<String, Object> properties = new HashMap<>();
        properties.put("error", errorMessage);
        properties.put("isErrorMarker", true);
        
        feature.put("geometry", geometry);
        feature.put("properties", properties);
        
        return feature;
    }
    
    /**
     * Simplify a geometry if it's too complex
     */
    private static Geometry simplifyGeometryIfNeeded(Geometry geom, int featureId) {
        if (geom == null) return null;
        
        try {
            int numPoints = countPoints(geom);
            
            // Only simplify if it exceeds the threshold
            if (numPoints > SIMPLIFICATION_THRESHOLD) {
                System.out.println("Feature #" + featureId + " has " + numPoints + 
                                  " points, simplifying...");
                
                // Calculate tolerance based on geometry bounds
                double tolerance = geom.getEnvelopeInternal().getWidth() * TOLERANCE_FACTOR;
                
                // Don't allow tolerance to be too small
                tolerance = Math.max(tolerance, 0.0001);
                
                // Simplify the geometry
                Geometry simplified = DouglasPeuckerSimplifier.simplify(geom, tolerance);
                
                int newNumPoints = countPoints(simplified);
                System.out.println("Simplified from " + numPoints + " to " + newNumPoints + " points");
                
                // If still too complex, simplify again with higher tolerance
                if (newNumPoints > MAX_POINTS_PER_GEOMETRY) {
                    double higherTolerance = tolerance * 5;
                    simplified = DouglasPeuckerSimplifier.simplify(geom, higherTolerance);
                    System.out.println("Further simplified to " + countPoints(simplified) + " points");
                }
                
                return simplified;
            }
            
            return geom;
        } catch (Exception e) {
            System.err.println("Error during geometry simplification: " + e.getMessage());
            return geom; // Return original if simplification fails
        }
    }
    
    /**
     * Count points in a geometry
     */
    private static int countPoints(Geometry geom) {
        if (geom == null) return 0;
        
        try {
            if (geom instanceof Point) {
                return 1;
            } else if (geom instanceof LineString) {
                return ((LineString) geom).getNumPoints();
            } else if (geom instanceof Polygon) {
                Polygon poly = (Polygon) geom;
                int count = poly.getExteriorRing().getNumPoints();
                for (int i = 0; i < poly.getNumInteriorRing(); i++) {
                    count += poly.getInteriorRingN(i).getNumPoints();
                }
                return count;
            } else if (geom instanceof MultiPolygon || geom instanceof MultiLineString) {
                int count = 0;
                for (int i = 0; i < geom.getNumGeometries(); i++) {
                    count += countPoints(geom.getGeometryN(i));
                }
                return count;
            } else {
                return geom.getNumPoints();
            }
        } catch (Exception e) {
            System.err.println("Error counting points: " + e.getMessage());
            return SIMPLIFICATION_THRESHOLD + 1; // Assume it's complex if we can't count
        }
    }
    
    /**
     * Convert a single feature to GeoJSON with error handling and memory management
     */
    private static Map<String, Object> convertFeatureToGeoJson(SimpleFeature feature, int featureId) {
        Map<String, Object> featureJson = new HashMap<>();
        featureJson.put("type", "Feature");
        
        try {
            // Process geometry
            Object geomObj = feature.getDefaultGeometry();
            if (geomObj == null) {
                // Create a placeholder for null geometries
                Map<String, Object> nullGeometry = new HashMap<>();
                nullGeometry.put("type", "Point");
                nullGeometry.put("coordinates", new double[] {0, 0});
                featureJson.put("geometry", nullGeometry);
                
                Map<String, Object> properties = new HashMap<>();
                properties.put("error", "Null geometry");
                properties.put("featureId", featureId);
                featureJson.put("properties", properties);
                
                return featureJson;
            }
            
            Geometry geometry = (Geometry) geomObj;
            
            // Simplify the geometry if it's too complex
            geometry = simplifyGeometryIfNeeded(geometry, featureId);
            
            Map<String, Object> geometryJson = new HashMap<>();
            
            // Handle different geometry types
            try {
                if (geometry instanceof Point) {
                    extractPointGeometry(geometry, geometryJson);
                } else if (geometry instanceof Polygon) {
                    extractPolygonGeometry(geometry, geometryJson);
                } else if (geometry instanceof MultiPolygon) {
                    extractMultiPolygonGeometry(geometry, geometryJson);
                } else if (geometry instanceof LineString) {
                    extractLineStringGeometry(geometry, geometryJson);
                } else if (geometry instanceof MultiLineString) {
                    extractMultiLineStringGeometry(geometry, geometryJson);
                } else {
                    // Generic fallback for unsupported types
                    System.out.println("Using fallback for unsupported geometry type: " + 
                                      geometry.getGeometryType());
                    extractPointGeometry(geometry.getCentroid(), geometryJson);
                    
                    // Add a note about the original type
                    geometryJson.put("originalType", geometry.getGeometryType());
                }
            } catch (OutOfMemoryError oom) {
                // Handle memory errors during geometry processing
                System.err.println("OUT OF MEMORY processing geometry: " + oom.getMessage());
                geometryJson.put("type", "Point");
                geometryJson.put("coordinates", new double[] {0, 0});
                geometryJson.put("error", "Memory limit exceeded");
            } catch (Exception e) {
                // Handle other errors during geometry processing
                System.err.println("Error extracting geometry: " + e.getMessage());
                geometryJson.put("type", "Point");
                geometryJson.put("coordinates", new double[] {0, 0});
                geometryJson.put("error", e.getMessage());
            }
            
            featureJson.put("geometry", geometryJson);
            
            // Process attributes with comprehensive error handling
            Map<String, Object> properties = new HashMap<>();
            
            // Add feature ID to help with debugging
            properties.put("featureId", featureId);
            
            // Process each attribute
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
                    // Continue with next attribute
                }
            }
            
            featureJson.put("properties", properties);
            return featureJson;
        } catch (Exception e) {
            System.err.println("Error converting feature to GeoJSON: " + e.getMessage());
            
            // Create a fallback feature as a point with an error message
            Map<String, Object> fallbackFeature = new HashMap<>();
            fallbackFeature.put("type", "Feature");
            
            Map<String, Object> geometry = new HashMap<>();
            geometry.put("type", "Point");
            geometry.put("coordinates", new double[] {0, 0});
            
            Map<String, Object> properties = new HashMap<>();
            properties.put("error", "Failed to convert feature: " + e.getMessage());
            properties.put("featureId", featureId);
            
            fallbackFeature.put("geometry", geometry);
            fallbackFeature.put("properties", properties);
            
            return fallbackFeature;
        }
    }
    
    /**
     * Extract Point geometry
     */
    private static void extractPointGeometry(Geometry geometry, Map<String, Object> geometryJson) {
        Point point = (Point) geometry;
        geometryJson.put("type", "Point");
        
        // Safety check for NaN or Infinity
        double x = point.getX();
        double y = point.getY();
        
        if (Double.isNaN(x) || Double.isInfinite(x)) x = 0;
        if (Double.isNaN(y) || Double.isInfinite(y)) y = 0;
        
        geometryJson.put("coordinates", new double[] {x, y});
    }
    
    /**
     * Extract LineString geometry
     */
    private static void extractLineStringGeometry(Geometry geometry, Map<String, Object> geometryJson) {
        LineString lineString = (LineString) geometry;
        geometryJson.put("type", "LineString");
        
        Object lineCoords = extractLineStringCoordinates(lineString);
        geometryJson.put("coordinates", lineCoords);
    }
    
    /**
     * Extract MultiLineString geometry
     */
    private static void extractMultiLineStringGeometry(Geometry geometry, Map<String, Object> geometryJson) {
        MultiLineString multiLineString = (MultiLineString) geometry;
        geometryJson.put("type", "MultiLineString");
        
        Object multiLineCoords = extractMultiLineStringCoordinates(multiLineString);
        geometryJson.put("coordinates", multiLineCoords);
    }
    
    /**
     * Extract Polygon geometry
     */
    private static void extractPolygonGeometry(Geometry geometry, Map<String, Object> geometryJson) {
        Polygon polygon = (Polygon) geometry;
        geometryJson.put("type", "Polygon");
        
        Object polygonCoords = extractPolygonCoordinates(polygon);
        geometryJson.put("coordinates", polygonCoords);
    }
    
    /**
     * Extract MultiPolygon geometry
     */
    private static void extractMultiPolygonGeometry(Geometry geometry, Map<String, Object> geometryJson) {
        MultiPolygon multiPolygon = (MultiPolygon) geometry;
        geometryJson.put("type", "MultiPolygon");
        
        Object multiPolygonCoords = extractMultiPolygonCoordinates(multiPolygon);
        geometryJson.put("coordinates", multiPolygonCoords);
    }
    
    /**
     * Get metadata from a shapefile with robust error handling
     */
    public static Map<String, Object> getShapefileMetadata(URL shapefileUrl) throws IOException {
        Map<String, Object> metadata = new HashMap<>();
        ShapefileDataStore dataStore = null;
        
        try {
            System.out.println("Getting metadata for shapefile: " + shapefileUrl);
            
            // Try to open the shapefile
            try {
                dataStore = new ShapefileDataStore(shapefileUrl);
                dataStore.setCharset(StandardCharsets.UTF_8);
            } catch (OutOfMemoryError e) {
                System.err.println("OUT OF MEMORY during metadata extraction: " + e.getMessage());
                metadata.put("error", "Memory limit exceeded opening shapefile for metadata");
                metadata.put("geometryType", "Unknown");
                metadata.put("featureCount", 0);
                return metadata;
            } catch (Exception e) {
                System.err.println("ERROR opening shapefile for metadata: " + e.getMessage());
                metadata.put("error", e.getMessage());
                metadata.put("geometryType", "Unknown");
                metadata.put("featureCount", 0);
                return metadata;
            }
            
            try {
                String typeName = dataStore.getTypeNames()[0];
                SimpleFeatureSource featureSource = dataStore.getFeatureSource(typeName);
                SimpleFeatureCollection features = featureSource.getFeatures();
                SimpleFeatureType schema = featureSource.getSchema();
                
                // Get geometry type
                GeometryDescriptor geomDesc = schema.getGeometryDescriptor();
                String geometryType = geomDesc != null ? geomDesc.getType().getBinding().getSimpleName() : "Unknown";
                metadata.put("geometryType", geometryType);
                
                // Get CRS information
                try {
                    CoordinateReferenceSystem crs = schema.getCoordinateReferenceSystem();
                    String projectionInfo = crs != null ? CRS.toSRS(crs) : "Unknown";
                    metadata.put("projectionInfo", projectionInfo);
                } catch (Exception e) {
                    System.err.println("Error getting CRS info: " + e.getMessage());
                    metadata.put("projectionInfo", "Error: " + e.getMessage());
                }
                
                // Get bounds with safety checks
                try {
                    ReferencedEnvelope bounds = featureSource.getBounds();
                    if (bounds != null) {
                        Map<String, Double> boundsMap = new HashMap<>();
                        
                        // Check for NaN or infinite values
                        double maxY = bounds.getMaxY();
                        double minY = bounds.getMinY();
                        double maxX = bounds.getMaxX();
                        double minX = bounds.getMinX();
                        
                        boundsMap.put("north", Double.isFinite(maxY) ? maxY : 90.0);
                        boundsMap.put("south", Double.isFinite(minY) ? minY : -90.0);
                        boundsMap.put("east", Double.isFinite(maxX) ? maxX : 180.0);
                        boundsMap.put("west", Double.isFinite(minX) ? minX : -180.0);
                        
                        metadata.put("bounds", boundsMap);
                    } else {
                        // Default bounds if not available
                        Map<String, Double> boundsMap = new HashMap<>();
                        boundsMap.put("north", 90.0);
                        boundsMap.put("south", -90.0);
                        boundsMap.put("east", 180.0);
                        boundsMap.put("west", -180.0);
                        metadata.put("bounds", boundsMap);
                    }
                } catch (Exception e) {
                    System.err.println("Error getting bounds: " + e.getMessage());
                    // Default bounds if error occurs
                    Map<String, Double> boundsMap = new HashMap<>();
                    boundsMap.put("north", 90.0);
                    boundsMap.put("south", -90.0);
                    boundsMap.put("east", 180.0);
                    boundsMap.put("west", -180.0);
                    metadata.put("bounds", boundsMap);
                }
                
                // Get attribute fields
                try {
                    List<String> attributeFields = new ArrayList<>();
                    for (AttributeDescriptor attr : schema.getAttributeDescriptors()) {
                        String name = attr.getLocalName();
                        if (!(attr instanceof GeometryDescriptor)) {
                            attributeFields.add(name);
                        }
                    }
                    metadata.put("attributeFields", attributeFields);
                } catch (Exception e) {
                    System.err.println("Error getting attribute fields: " + e.getMessage());
                    metadata.put("attributeFields", new ArrayList<String>());
                }
                
                // Get feature count
                try {
                    int featureCount = features.size();
                    metadata.put("featureCount", featureCount);
                    
                    // Add note about large files
                    if (featureCount > MAX_FEATURES) {
                        metadata.put("note", "Large file - display may be limited to " + MAX_FEATURES + " features");
                    }
                } catch (Exception e) {
                    System.err.println("Error getting feature count: " + e.getMessage());
                    metadata.put("featureCount", 0);
                    metadata.put("countError", e.getMessage());
                }
                
                // Add file size estimate
                metadata.put("largeFile", features.size() > MAX_FEATURES);
                
                return metadata;
            } catch (Exception e) {
                System.err.println("Error extracting metadata: " + e.getMessage());
                e.printStackTrace();
                
                // Return partial metadata with error
                metadata.put("error", e.getMessage());
                metadata.put("geometryType", "Unknown (Error)");
                metadata.put("featureCount", 0);
                
                return metadata;
            }
        } finally {
            // Clean up resources
            if (dataStore != null) {
                try {
                    dataStore.dispose();
                } catch (Exception e) {
                    System.err.println("Error disposing datastore: " + e.getMessage());
                }
            }
        }
    }
    
    /**
     * Extract coordinates from a LineString with comprehensive error handling
     */
    private static Object extractLineStringCoordinates(LineString lineString) {
        if (lineString == null) {
            return new double[][] {{0, 0}};
        }
        
        try {
            int numPoints = lineString.getNumPoints();
            
            // Limit number of points for very complex lines
            int pointLimit = Math.min(numPoints, MAX_POINTS_PER_GEOMETRY);
            double pointStep = 1.0;
            
            // If we're limiting points, calculate appropriate step size
            if (numPoints > pointLimit) {
                pointStep = (double) numPoints / pointLimit;
                System.out.println("Reducing LineString from " + numPoints + " to " + pointLimit + " points");
            }
            
            List<double[]> coordinates = new ArrayList<>();
            
            // Always include the first point
            Point firstPoint = lineString.getPointN(0);
            if (firstPoint != null) {
                coordinates.add(new double[] {firstPoint.getX(), firstPoint.getY()});
            }
            
            // Add intermediate points based on step size
            for (int i = 1; i < numPoints - 1; i++) {
                // Only add points at approximately the step interval
                if (i % Math.max(1, (int)pointStep) == 0) {
                    Point point = lineString.getPointN(i);
                    if (point != null) {
                        double x = point.getX();
                        double y = point.getY();
                        
                        // Skip invalid coordinates
                        if (Double.isNaN(x) || Double.isInfinite(x) || 
                            Double.isNaN(y) || Double.isInfinite(y)) {
                            continue;
                        }
                        
                        coordinates.add(new double[] {x, y});
                    }
                }
            }
            
            // Always include the last point
            if (numPoints > 1) {
                Point lastPoint = lineString.getPointN(numPoints - 1);
                if (lastPoint != null) {
                    coordinates.add(new double[] {lastPoint.getX(), lastPoint.getY()});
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
     * Extract coordinates from a MultiLineString with comprehensive error handling
     */
    private static Object extractMultiLineStringCoordinates(MultiLineString multiLineString) {
        if (multiLineString == null) {
            return new double[][][] {{{0, 0}}};
        }
        
        try {
            List<Object> coordinates = new ArrayList<>();
            
            // Limit the number of geometries to process
            int geometryCount = multiLineString.getNumGeometries();
            int limit = Math.min(geometryCount, 100); // Process at most 100 line strings
            
            System.out.println("Processing MultiLineString with " + geometryCount + 
                              " geometries (limiting to " + limit + ")");
            
            for (int i = 0; i < limit; i++) {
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
     * Extract coordinates from a Polygon with comprehensive error handling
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
            
            // Add interior rings (holes), limiting the number processed
            try {
                int numInteriorRings = polygon.getNumInteriorRing();
                int ringLimit = Math.min(numInteriorRings, 10); // Process at most 10 interior rings
                
                for (int i = 0; i < ringLimit; i++) {
                    try {
                        LineString interiorRing = polygon.getInteriorRingN(i);
                        if (interiorRing != null) {
                            coordinates.add(extractLineStringCoordinates(interiorRing));
                        }
                    } catch (Exception e) {
                        System.err.println("Error extracting interior ring at index " + i + ": " + e.getMessage());
                    }
                }
                
                if (numInteriorRings > ringLimit) {
                    System.out.println("Limited interior rings from " + numInteriorRings + " to " + ringLimit);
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
     * Extract coordinates from a MultiPolygon with comprehensive error handling
     * GeoJSON format for MultiPolygon: [ polygon1, polygon2, ... ]
     */
    private static Object extractMultiPolygonCoordinates(MultiPolygon multiPolygon) {
        if (multiPolygon == null) {
            return new double[][][][] {{{{0, 0}}}};
        }
        
        try {
            List<Object> coordinates = new ArrayList<>();
            
            int geometryCount = multiPolygon.getNumGeometries();
            int limit = Math.min(geometryCount, 50); // Process at most 50 polygons
            
            System.out.println("Processing MultiPolygon with " + geometryCount + 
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
                if (i > 0 && i % 10 == 0) {
                    System.out.println("Processed " + i + " polygons so far");
                }
            }
            
            if (geometryCount > limit) {
                System.out.println("Limited MultiPolygon processing from " + geometryCount + 
                                  " to " + limit + " polygons");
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