package com.cid.foldermanagerback.controller;

import com.cid.foldermanagerback.model.Entity;
import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.repository.EntityRepository;
import com.cid.foldermanagerback.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/auth")
@CrossOrigin(origins = "http://localhost:4200", allowCredentials = "true") // Updated to allow credentials
public class AuthController {

    private final UserService userService;
    private final EntityRepository entityRepository;

    public AuthController(UserService userService, EntityRepository entityRepository) {
        this.userService = userService;
        this.entityRepository = entityRepository;
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null) {
            String username = authentication.getName();
            return userService.getUserByUsername(username).orElse(null);
        }
        return null;
    }

    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@RequestBody Map<String, Object> registrationRequest) {
        try {
            // Get current authenticated user
            User currentUser = getCurrentUser();
            if (currentUser == null || !currentUser.isAdmin()) {
                return ResponseEntity.status(403).body(Map.of("error", "Only administrators can register new users"));
            }

            // Extract registration data
            String username = (String) registrationRequest.get("username");
            String email = (String) registrationRequest.get("email");
            String password = (String) registrationRequest.get("password");
            String firstName = (String) registrationRequest.get("firstName");
            String lastName = (String) registrationRequest.get("lastName");
            Boolean isAdmin = (Boolean) registrationRequest.get("isAdmin");
            Boolean isDisabled = (Boolean) registrationRequest.get("isDisabled");
            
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
            if (firstName == null || firstName.trim().isEmpty()) {
                errors.put("firstName", "First name is required");
            }
            if (lastName == null || lastName.trim().isEmpty()) {
                errors.put("lastName", "Last name is required");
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
            user.setFirstName(firstName != null ? firstName.trim() : "User");
            user.setLastName(lastName != null ? lastName.trim() : "Unknown");
            user.setAdmin(isAdmin != null ? isAdmin : false);
            user.setDisabled(isDisabled != null ? isDisabled : false);
            user.setEntity(entityOpt.get());

            try {
                User createdUser = userService.registerUser(user);
                
                // Return success response without exposing sensitive data
                Map<String, Object> response = new HashMap<>();
                response.put("id", createdUser.getId());
                response.put("username", createdUser.getUsername());
                response.put("email", createdUser.getEmail());
                response.put("firstName", createdUser.getFirstName());
                response.put("lastName", createdUser.getLastName());
                response.put("isAdmin", createdUser.isAdmin());
                response.put("isDisabled", createdUser.isDisabled());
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

        String usernameOrEmail = authentication.getName();
        Optional<User> userOpt = userService.getUserByUsernameOrEmail(usernameOrEmail);
        
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            Map<String, Object> response = new HashMap<>();
            response.put("id", user.getId());
            response.put("username", user.getUsername());
            response.put("email", user.getEmail());
            response.put("firstName", user.getFirstName());
            response.put("lastName", user.getLastName());
            response.put("entityId", user.getEntity().getId());
            response.put("entityName", user.getEntity().getName());
            response.put("isAdmin", user.isAdmin());
            response.put("isDisabled", user.isDisabled());
            
            return ResponseEntity.ok(response);
        }
        
        return ResponseEntity.status(401).body(Map.of("error", "User not found"));
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(Authentication authentication, @RequestBody Map<String, String> profileRequest) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Authentication required"));
        }

        String username = authentication.getName();
        String newUsername = profileRequest.get("username");
        String newEmail = profileRequest.get("email");
        String firstName = profileRequest.get("firstName");
        String lastName = profileRequest.get("lastName");

        if (newUsername == null || newUsername.trim().isEmpty() || 
            newEmail == null || newEmail.trim().isEmpty() ||
            firstName == null || firstName.trim().isEmpty() ||
            lastName == null || lastName.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "All fields are required"));
        }

        try {
            User updatedUser = userService.updateProfile(username, newUsername.trim(), newEmail.trim(), firstName.trim(), lastName.trim());
            Map<String, Object> response = new HashMap<>();
            response.put("id", updatedUser.getId());
            response.put("username", updatedUser.getUsername());
            response.put("email", updatedUser.getEmail());
            response.put("firstName", updatedUser.getFirstName());
            response.put("lastName", updatedUser.getLastName());
            response.put("entityId", updatedUser.getEntity().getId());
            response.put("entityName", updatedUser.getEntity().getName());
            response.put("isAdmin", updatedUser.isAdmin());
            
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to update profile"));
        }
    }

    @PutMapping("/change-password")
    public ResponseEntity<?> changePassword(Authentication authentication, @RequestBody Map<String, String> passwordRequest) {
        if (authentication == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Authentication required"));
        }

        String username = authentication.getName();
        String currentPassword = passwordRequest.get("currentPassword");
        String newPassword = passwordRequest.get("newPassword");

        if (currentPassword == null || currentPassword.trim().isEmpty() || 
            newPassword == null || newPassword.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Current password and new password are required"));
        }

        try {
            userService.changePassword(username, currentPassword, newPassword);
            return ResponseEntity.ok(Map.of("message", "Password changed successfully"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to change password"));
        }
    }
}
