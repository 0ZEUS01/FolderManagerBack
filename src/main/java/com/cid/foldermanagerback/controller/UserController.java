package com.cid.foldermanagerback.controller;

import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.repository.UserRepository;
import com.cid.foldermanagerback.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "http://localhost:4200", allowCredentials = "true") // Updated to allow credentials
public class UserController {

    private final UserRepository userRepository;
    private final UserService userService;

    public UserController(UserRepository userRepository, UserService userService) {
        this.userRepository = userRepository;
        this.userService = userService;
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new SecurityException("User not found"));
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getAllUsers() {
        User currentUser = getCurrentUser();
        
        // Only admin can see all users
        if (!currentUser.isAdmin()) {
            return ResponseEntity.status(403).build();
        }
        
        List<Map<String, Object>> users = userRepository.findAll().stream()
                .map(user -> {
                    Map<String, Object> userMap = new HashMap<>();
                    userMap.put("id", user.getId());
                    userMap.put("username", user.getUsername());
                    userMap.put("email", user.getEmail());
                    userMap.put("firstName", user.getFirstName());
                    userMap.put("lastName", user.getLastName());
                    userMap.put("poste", user.getPoste());
                    userMap.put("isAdmin", user.isAdmin());
                    userMap.put("isDisabled", user.isDisabled());
                    if (user.getEntity() != null) {
                        userMap.put("entityId", user.getEntity().getId());
                        userMap.put("entityName", user.getEntity().getName());
                    }
                    return userMap;
                })
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(users);
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<?> getUserById(@PathVariable Long id) {
        User currentUser = getCurrentUser();
        
        // Only admin can see user details
        if (!currentUser.isAdmin()) {
            return ResponseEntity.status(403).build();
        }
        
        Optional<User> userOpt = userService.getUserById(id);
        if (userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        User user = userOpt.get();
        Map<String, Object> userMap = new HashMap<>();
        userMap.put("id", user.getId());
        userMap.put("username", user.getUsername());
        userMap.put("email", user.getEmail());
        userMap.put("firstName", user.getFirstName());
        userMap.put("lastName", user.getLastName());
        userMap.put("poste", user.getPoste());
        userMap.put("isAdmin", user.isAdmin());
        userMap.put("isDisabled", user.isDisabled());
        if (user.getEntity() != null) {
            userMap.put("entityId", user.getEntity().getId());
            userMap.put("entityName", user.getEntity().getName());
        }
        
        return ResponseEntity.ok(userMap);
    }
    
    @PutMapping("/{id}")
    public ResponseEntity<?> updateUser(@PathVariable Long id, @RequestBody Map<String, Object> userRequest) {
        User currentUser = getCurrentUser();
        
        // Only admin can update users
        if (!currentUser.isAdmin()) {
            return ResponseEntity.status(403).build();
        }
        
        Optional<User> userOpt = userService.getUserById(id);
        if (userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        User user = userOpt.get();
        String originalPassword = user.getPassword(); // Store the original password
        
        // Update user properties
        if (userRequest.containsKey("username")) {
            user.setUsername((String) userRequest.get("username"));
        }
        
        if (userRequest.containsKey("email")) {
            user.setEmail((String) userRequest.get("email"));
        }
        
        if (userRequest.containsKey("firstName")) {
            user.setFirstName((String) userRequest.get("firstName"));
        }
        
        if (userRequest.containsKey("lastName")) {
            user.setLastName((String) userRequest.get("lastName"));
        }
        
        if (userRequest.containsKey("poste")) {
            user.setPoste((String) userRequest.get("poste"));
        }
        
        if (userRequest.containsKey("isAdmin")) {
            user.setAdmin((Boolean) userRequest.get("isAdmin"));
        }
        
        // Only update isDisabled if explicitly included
        if (userRequest.containsKey("isDisabled")) {
            user.setDisabled((Boolean) userRequest.get("isDisabled"));
        }
        
        // CRITICAL: ensure the password remains unchanged during regular user updates
        user.setPassword(originalPassword);
        
        try {
            // Directly update the user without going through the UserService.updateUser method
            // which has special password handling logic
            User updatedUser = userRepository.save(user);
            
            // Create response
            Map<String, Object> userMap = new HashMap<>();
            userMap.put("id", updatedUser.getId());
            userMap.put("username", updatedUser.getUsername());
            userMap.put("email", updatedUser.getEmail());
            userMap.put("firstName", updatedUser.getFirstName());
            userMap.put("lastName", updatedUser.getLastName());
            userMap.put("poste", updatedUser.getPoste());
            userMap.put("isAdmin", updatedUser.isAdmin());
            userMap.put("isDisabled", updatedUser.isDisabled());
            if (updatedUser.getEntity() != null) {
                userMap.put("entityId", updatedUser.getEntity().getId());
                userMap.put("entityName", updatedUser.getEntity().getName());
            }
            
            return ResponseEntity.ok(userMap);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
    
    @PatchMapping("/{id}/toggle-status")
    public ResponseEntity<?> toggleUserStatus(@PathVariable Long id, @RequestBody Map<String, Object> statusRequest) {
        User currentUser = getCurrentUser();
        
        // Only admin can toggle user status
        if (!currentUser.isAdmin()) {
            return ResponseEntity.status(403).build();
        }
        
        Optional<User> userOpt = userService.getUserById(id);
        if (userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        
        try {
            boolean newStatus = statusRequest.containsKey("isDisabled") ? 
                (Boolean) statusRequest.get("isDisabled") : 
                !userOpt.get().isDisabled();
                
            User updatedUser = userService.toggleUserStatus(id, newStatus);
            
            // Create response
            Map<String, Object> userMap = new HashMap<>();
            userMap.put("id", updatedUser.getId());
            userMap.put("username", updatedUser.getUsername());
            userMap.put("email", updatedUser.getEmail());
            userMap.put("firstName", updatedUser.getFirstName());
            userMap.put("lastName", updatedUser.getLastName());
            userMap.put("poste", updatedUser.getPoste());
            userMap.put("isAdmin", updatedUser.isAdmin());
            userMap.put("isDisabled", updatedUser.isDisabled());
            if (updatedUser.getEntity() != null) {
                userMap.put("entityId", updatedUser.getEntity().getId());
                userMap.put("entityName", updatedUser.getEntity().getName());
            }
            
            return ResponseEntity.ok(userMap);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
    
    @PostMapping("/{id}/reset-password")
    public ResponseEntity<?> resetUserPassword(@PathVariable Long id, @RequestBody Map<String, Object> passwordRequest) {
        User currentUser = getCurrentUser();
        
        // Only admin can reset passwords
        if (!currentUser.isAdmin()) {
            return ResponseEntity.status(403).build();
        }
        
        if (!passwordRequest.containsKey("newPassword") || passwordRequest.get("newPassword") == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "New password is required"));
        }
        
        String newPassword = (String) passwordRequest.get("newPassword");
        if (newPassword.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "New password cannot be empty"));
        }
        
        try {
            User updatedUser = userService.resetPassword(id, newPassword);
            
            // Create response (without sending back password details)
            Map<String, Object> userMap = new HashMap<>();
            userMap.put("id", updatedUser.getId());
            userMap.put("username", updatedUser.getUsername());
            userMap.put("email", updatedUser.getEmail());
            userMap.put("firstName", updatedUser.getFirstName());
            userMap.put("lastName", updatedUser.getLastName());
            userMap.put("poste", updatedUser.getPoste());
            userMap.put("isAdmin", updatedUser.isAdmin());
            userMap.put("isDisabled", updatedUser.isDisabled());
            if (updatedUser.getEntity() != null) {
                userMap.put("entityId", updatedUser.getEntity().getId());
                userMap.put("entityName", updatedUser.getEntity().getName());
            }
            
            return ResponseEntity.ok(userMap);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
