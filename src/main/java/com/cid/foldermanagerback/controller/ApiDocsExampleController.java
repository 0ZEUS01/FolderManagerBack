package com.cid.foldermanagerback.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * This is an example controller class that demonstrates how to properly document
 * API endpoints and their parameters using OpenAPI/Swagger annotations.
 * 
 * Use this as a reference for documenting other controllers.
 */
@Tag(name = "API Documentation Example", description = "Example endpoints with proper parameter documentation")
@RestController
@RequestMapping("/api/docs-example")
public class ApiDocsExampleController {

    /**
     * Example endpoint with path variable
     */
    @Operation(
        summary = "Get item by ID", 
        description = "Example endpoint that retrieves an item by its ID"
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Item found"),
        @ApiResponse(responseCode = "404", description = "Item not found")
    })
    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getItem(
            @Parameter(
                description = "Item ID", 
                required = true,
                example = "123",
                in = ParameterIn.PATH
            ) 
            @PathVariable Long id) {
        
        Map<String, Object> response = new HashMap<>();
        response.put("id", id);
        response.put("name", "Example Item " + id);
        return ResponseEntity.ok(response);
    }

    /**
     * Example endpoint with request parameters
     */
    @Operation(
        summary = "Search items", 
        description = "Example endpoint that searches for items based on query parameters"
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Search results")
    })
    @GetMapping("/search")
    public ResponseEntity<Map<String, Object>> searchItems(
            @Parameter(
                description = "Search query", 
                required = false,
                example = "example",
                in = ParameterIn.QUERY
            ) 
            @RequestParam(required = false) String query,
            
            @Parameter(
                description = "Page number (zero-based)", 
                required = false,
                example = "0",
                in = ParameterIn.QUERY
            ) 
            @RequestParam(defaultValue = "0") int page,
            
            @Parameter(
                description = "Page size", 
                required = false,
                example = "10",
                in = ParameterIn.QUERY
            ) 
            @RequestParam(defaultValue = "10") int size) {
        
        Map<String, Object> response = new HashMap<>();
        response.put("query", query);
        response.put("page", page);
        response.put("size", size);
        return ResponseEntity.ok(response);
    }

    /**
     * Example endpoint with request body
     */
    @Operation(
        summary = "Create item", 
        description = "Example endpoint that creates a new item"
    )
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Item created successfully"),
        @ApiResponse(responseCode = "400", description = "Invalid input")
    })
    @PostMapping
    public ResponseEntity<Map<String, Object>> createItem(
            @Parameter(
                description = "Item details", 
                required = true,
                content = @Content(schema = @Schema(implementation = ItemRequest.class))
            ) 
            @RequestBody ItemRequest request) {
        
        Map<String, Object> response = new HashMap<>();
        response.put("name", request.getName());
        response.put("description", request.getDescription());
        return ResponseEntity.ok(response);
    }

    /**
     * Example request body class
     */
    public static class ItemRequest {
        @Schema(description = "Item name", example = "Example Item", required = true)
        private String name;
        
        @Schema(description = "Item description", example = "This is an example item", required = false)
        private String description;

        // Getters and setters
        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public String getDescription() {
            return description;
        }

        public void setDescription(String description) {
            this.description = description;
        }
    }
} 