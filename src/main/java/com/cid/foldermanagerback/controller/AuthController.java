package com.cid.foldermanagerback.controller;

import com.cid.foldermanagerback.model.Entity;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.repository.EntityRepository;
import com.cid.foldermanagerback.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/auth")
@CrossOrigin(origins = "*") // For development - restrict in production
public class AuthController {

    private final UserService userService;
    private final EntityRepository entityRepository;

    public AuthController(UserService userService, EntityRepository entityRepository) {
        this.userService = userService;
        this.entityRepository = entityRepository;
    }

    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@RequestBody Map<String, Object> registrationRequest) {
        try {
            // Log the received request
            System.out.println("Received registration request: " + registrationRequest);

            // Extract registration data
            String username = (String) registrationRequest.get("username");
            String email = (String) registrationRequest.get("email");
            String password = (String) registrationRequest.get("password");
            
            // Validate each field individually
            Map<String, String> errors = new HashMap<>();
            
            if (username == null || username.trim().isEmpty()) {
                errors.put("username", "Username is required");
            }
            if (email == null || email.trim().isEmpty()) {
                errors.put("email", "Email is required");
            }
            if (password == null || password.trim().isEmpty()) {
                errors.put("password", "Password is required");
            }
            
            if (!errors.isEmpty()) {
                return ResponseEntity.badRequest().body(errors);
            }

            // Use entityId from request or default to 1
            Long entityId = registrationRequest.get("entityId") != null 
                ? Long.valueOf(registrationRequest.get("entityId").toString()) 
                : 1L;

            // Find the entity
            Optional<Entity> entityOpt = entityRepository.findById(entityId);
            if (entityOpt.isEmpty()) {
                errors.put("entityId", "Entity not found with ID: " + entityId);
                return ResponseEntity.badRequest().body(errors);
            }

            // Create and save the user
            User user = new User();
            user.setUsername(username.trim());
            user.setEmail(email.trim());
            user.setPassword(password); // Will be encoded in UserService
            user.setEntity(entityOpt.get());

            try {
                User createdUser = userService.registerUser(user);
                
                // Return success response without exposing sensitive data
                Map<String, Object> response = new HashMap<>();
                response.put("id", createdUser.getId());
                response.put("username", createdUser.getUsername());
                response.put("email", createdUser.getEmail());
                response.put("entityId", createdUser.getEntity().getId());
                
                return ResponseEntity.ok(response);
            } catch (IllegalArgumentException e) {
                errors.put("error", e.getMessage());
                return ResponseEntity.badRequest().body(errors);
            }
        } catch (Exception e) {
            Map<String, String> errors = new HashMap<>();
            errors.put("error", "Registration failed: " + e.getMessage());
            return ResponseEntity.internalServerError().body(errors);
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(Authentication authentication) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Authentication required"));
        }

        String username = authentication.getName();
        Optional<User> userOpt = userService.getUserByUsername(username);
        
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            Map<String, Object> response = new HashMap<>();
            response.put("id", user.getId());
            response.put("username", user.getUsername());
            response.put("email", user.getEmail());
            response.put("entityId", user.getEntity().getId());
            
            return ResponseEntity.ok(response);
        }
        
        return ResponseEntity.status(401).body(Map.of("error", "User not found"));
    }
}
