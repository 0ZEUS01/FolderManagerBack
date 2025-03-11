package com.cid.foldermanagerback.controller;

import com.cid.foldermanagerback.model.Entity;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.repository.EntityRepository;
import com.cid.foldermanagerback.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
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
            // Extract registration data
            String username = (String) registrationRequest.get("username");
            String email = (String) registrationRequest.get("email");
            String password = (String) registrationRequest.get("password");
            Long entityId = Long.valueOf(registrationRequest.get("entityId").toString());

            // Validate input
            if (username == null || email == null || password == null) {
                return ResponseEntity.badRequest().body("Username, email, and password are required");
            }

            // Find the entity
            Optional<Entity> entityOpt = entityRepository.findById(entityId);
            if (entityOpt.isEmpty()) {
                return ResponseEntity.badRequest().body("Entity not found");
            }

            // Create and save the user
            User user = new User();
            user.setUsername(username);
            user.setEmail(email);
            user.setPassword(password); // Will be encoded in UserService
            user.setEntity(entityOpt.get());

            User createdUser = userService.registerUser(user);

            // Return success response without exposing sensitive data
            Map<String, Object> response = new HashMap<>();
            response.put("id", createdUser.getId());
            response.put("username", createdUser.getUsername());
            response.put("email", createdUser.getEmail());
            response.put("entityId", createdUser.getEntity().getId());

            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body("Registration failed: " + e.getMessage());
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login() {
        // The actual authentication is handled by Spring Security
        // This endpoint just returns user info if authentication was successful
        
        // Since we're using HTTP Basic Auth, the user is already authenticated when this endpoint is reached
        // In a real application, you might want to return a JWT token here instead
        return ResponseEntity.ok().body("Successfully authenticated");
    }
}
