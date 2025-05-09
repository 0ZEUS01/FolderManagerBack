package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserServiceImpl(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public User registerUser(User user) {
        // Check if username already exists
        if (userRepository.findByUsername(user.getUsername()).isPresent()) {
            throw new IllegalArgumentException("Username already exists");
        }
        
        // Encode the password before saving
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        
        // Set ID to null to ensure the database generates a new ID
        // This prevents conflicts with existing IDs
        user.setId(null);
        
        try {
            return userRepository.save(user);
        } catch (Exception e) {
            // If we get a primary key conflict, reset the sequence and try again
            if (e.getMessage() != null && e.getMessage().contains("duplicate key value violates unique constraint")) {
                // Reset sequence to max ID + 1
                resetUserIdSequence();
                
                // Try saving again
                return userRepository.save(user);
            }
            // Otherwise rethrow the exception
            throw e;
        }
    }

    /**
     * Resets the users_id_seq to the maximum ID in the users table + 1
     * Used when a conflict is detected (likely due to manual inserts)
     */
    private void resetUserIdSequence() {
        try {
            // Using native query to reset the sequence
            userRepository.resetUserIdSequence();
        } catch (Exception ex) {
            // Log the error but continue (we'll let the next save operation fail naturally if needed)
            System.err.println("Failed to reset user ID sequence: " + ex.getMessage());
        }
    }

    @Override
    public Optional<User> getUserById(Long id) {
        return userRepository.findById(id);
    }

    @Override
    public Optional<User> getUserByUsername(String username) {
        return userRepository.findByUsername(username);
    }

    @Override
    public Optional<User> getUserByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    @Override
    public Optional<User> getUserByUsernameOrEmail(String usernameOrEmail) {
        // First try to find by username
        Optional<User> user = getUserByUsername(usernameOrEmail);
        
        // If not found, try to find by email
        if (user.isEmpty()) {
            user = getUserByEmail(usernameOrEmail);
        }
        
        return user;
    }

    @Override
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @Override
    public User updateUser(User user) {
        Optional<User> existingUser = userRepository.findById(user.getId());
        
        if (existingUser.isPresent()) {
            User userToUpdate = existingUser.get();
            
            // Update mutable fields
            userToUpdate.setUsername(user.getUsername());
            userToUpdate.setEmail(user.getEmail());
            userToUpdate.setFirstName(user.getFirstName());
            userToUpdate.setLastName(user.getLastName());
            userToUpdate.setPoste(user.getPoste());
            userToUpdate.setAdmin(user.isAdmin());
            userToUpdate.setDisabled(user.isDisabled());
            
            // Only update password if it's provided (not null or empty)
            if (user.getPassword() != null && !user.getPassword().isEmpty()) {
                userToUpdate.setPassword(passwordEncoder.encode(user.getPassword()));
            }
            
            // Entity relationship should be preserved
            if (user.getEntity() != null) {
                userToUpdate.setEntity(user.getEntity());
            }
            
            return userRepository.save(userToUpdate);
        }
        
        throw new IllegalArgumentException("User not found");
    }

    @Override
    public void deleteUser(Long id) {
        userRepository.deleteById(id);
    }
    
    @Override
    public boolean deleteUserByUsername(String username) {
        Optional<User> userOpt = userRepository.findByUsername(username);
        if (userOpt.isPresent()) {
            userRepository.delete(userOpt.get());
            return true;
        }
        return false;
    }

    @Override
    public User updateProfile(String currentUsername, String newUsername, String newEmail, String firstName, String lastName, String poste) {
        // Get the current user
        Optional<User> currentUserOpt = userRepository.findByUsername(currentUsername);
        if (currentUserOpt.isEmpty()) {
            throw new IllegalArgumentException("User not found");
        }
        User currentUser = currentUserOpt.get();

        // Check if new username is already taken by another user
        if (!currentUsername.equals(newUsername)) {
            Optional<User> existingUser = userRepository.findByUsername(newUsername);
            if (existingUser.isPresent()) {
                throw new IllegalArgumentException("Username already exists");
            }
        }

        // Check if new email is already taken by another user
        if (!currentUser.getEmail().equals(newEmail)) {
            Optional<User> existingUser = userRepository.findByEmail(newEmail);
            if (existingUser.isPresent()) {
                throw new IllegalArgumentException("Email already exists");
            }
        }

        // Update the user's profile
        currentUser.setUsername(newUsername);
        currentUser.setEmail(newEmail);
        currentUser.setFirstName(firstName);
        currentUser.setLastName(lastName);
        currentUser.setPoste(poste);

        return userRepository.save(currentUser);
    }

    @Override
    public void changePassword(String username, String currentPassword, String newPassword) {
        // Get the user
        Optional<User> userOpt = userRepository.findByUsername(username);
        if (userOpt.isEmpty()) {
            throw new IllegalArgumentException("User not found");
        }
        User user = userOpt.get();

        // Verify current password
        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new IllegalArgumentException("Current password is incorrect");
        }

        // Update password
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    @Override
    public User toggleUserStatus(Long userId, boolean status) {
        Optional<User> existingUser = userRepository.findById(userId);
        
        if (existingUser.isPresent()) {
            User userToUpdate = existingUser.get();
            userToUpdate.setDisabled(status);
            return userRepository.save(userToUpdate);
        }
        
        throw new IllegalArgumentException("User not found");
    }

    @Override
    public User resetPassword(Long userId, String newPassword) {
        Optional<User> existingUser = userRepository.findById(userId);
        
        if (existingUser.isPresent()) {
            User userToUpdate = existingUser.get();
            userToUpdate.setPassword(passwordEncoder.encode(newPassword));
            return userRepository.save(userToUpdate);
        }
        
        throw new IllegalArgumentException("User not found");
    }
}
