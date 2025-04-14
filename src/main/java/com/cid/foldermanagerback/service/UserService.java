package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.model.User;

import java.util.List;
import java.util.Optional;

public interface UserService {
    User registerUser(User user);
    Optional<User> getUserById(Long id);
    Optional<User> getUserByUsername(String username);
    Optional<User> getUserByEmail(String email);
    Optional<User> getUserByUsernameOrEmail(String usernameOrEmail);
    List<User> getAllUsers();
    User updateUser(User user);
    void deleteUser(Long id);
    boolean deleteUserByUsername(String username);
    User updateProfile(String currentUsername, String newUsername, String newEmail, String firstName, String lastName, String poste);
    void changePassword(String username, String currentPassword, String newPassword);
    User toggleUserStatus(Long userId, boolean status);
    User resetPassword(Long userId, String newPassword);
}
