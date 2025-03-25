package com.cid.foldermanagerback.controller;

import com.cid.foldermanagerback.model.Entity;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.repository.EntityRepository;
import com.cid.foldermanagerback.repository.UserRepository;
import com.cid.foldermanagerback.exception.SecurityException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/entities")
@CrossOrigin(origins = "http://localhost:4200", allowCredentials = "true") // Updated to allow credentials
public class EntityController {

    private final EntityRepository entityRepository;
    private final UserRepository userRepository;

    public EntityController(EntityRepository entityRepository, UserRepository userRepository) {
        this.entityRepository = entityRepository;
        this.userRepository = userRepository;
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new SecurityException("User not found"));
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getAllEntities() {
        // Return all entities - this endpoint could be restricted in a real-world scenario
        List<Map<String, Object>> entities = entityRepository.findAll().stream()
                .map(entity -> {
                    Map<String, Object> entityMap = new HashMap<>();
                    entityMap.put("id", entity.getId());
                    entityMap.put("name", entity.getName());
                    entityMap.put("description", entity.getDescription());
                    return entityMap;
                })
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(entities);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getEntity(@PathVariable Long id) {
        return entityRepository.findById(id)
                .map(entity -> {
                    Map<String, Object> response = new HashMap<>();
                    response.put("id", entity.getId());
                    response.put("name", entity.getName());
                    response.put("description", entity.getDescription());
                    return ResponseEntity.ok(response);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> createEntity(@RequestBody Entity entity) {
        // Only admins should be able to create entities
        Entity savedEntity = entityRepository.save(entity);
        
        Map<String, Object> response = new HashMap<>();
        response.put("id", savedEntity.getId());
        response.put("name", savedEntity.getName());
        response.put("description", savedEntity.getDescription());
        
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateEntity(@PathVariable Long id, @RequestBody Entity entity) {
        // Only admins should be able to update entities
        return entityRepository.findById(id)
                .map(existingEntity -> {
                    existingEntity.setName(entity.getName());
                    existingEntity.setDescription(entity.getDescription());
                    
                    Entity updatedEntity = entityRepository.save(existingEntity);
                    
                    Map<String, Object> response = new HashMap<>();
                    response.put("id", updatedEntity.getId());
                    response.put("name", updatedEntity.getName());
                    response.put("description", updatedEntity.getDescription());
                    
                    return ResponseEntity.ok(response);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteEntity(@PathVariable Long id) {
        // Only admins should be able to delete entities
        return entityRepository.findById(id)
                .map(entity -> {
                    // Check if the entity has associated users
                    if (!entity.getUsers().isEmpty()) {
                        return ResponseEntity.badRequest()
                                .body("Cannot delete entity with associated users");
                    }
                    
                    entityRepository.delete(entity);
                    return ResponseEntity.noContent().build();
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/current")
    public ResponseEntity<?> getCurrentUserEntity() {
        User currentUser = getCurrentUser();
        Entity entity = currentUser.getEntity();
        
        if (entity != null) {
            Map<String, Object> response = new HashMap<>();
            response.put("id", entity.getId());
            response.put("name", entity.getName());
            response.put("description", entity.getDescription());
            
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.notFound().build();
        }
    }
}
