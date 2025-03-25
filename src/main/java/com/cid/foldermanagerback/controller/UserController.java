package com.cid.foldermanagerback.controller;

import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.repository.UserRepository;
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

    public UserController(UserRepository userRepository) {
        this.userRepository = userRepository;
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
                    userMap.put("isAdmin", user.isAdmin());
                    if (user.getEntity() != null) {
                        userMap.put("entityId", user.getEntity().getId());
                        userMap.put("entityName", user.getEntity().getName());
                    }
                    return userMap;
                })
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(users);
    }
}
