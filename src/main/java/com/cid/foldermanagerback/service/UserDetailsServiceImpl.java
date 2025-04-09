package com.cid.foldermanagerback.service;

import com.cid.foldermanagerback.model.User;
import com.cid.foldermanagerback.repository.UserRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.Optional;

@Service
public class UserDetailsServiceImpl implements UserDetailsService {

    private final UserRepository userRepository;

    public UserDetailsServiceImpl(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String usernameOrEmail) throws UsernameNotFoundException {
        // First try to find user by username
        Optional<User> userOpt = userRepository.findByUsername(usernameOrEmail);
        
        // If not found, try to find user by email
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByEmail(usernameOrEmail);
        }
        
        User user = userOpt.orElseThrow(() -> 
            new UsernameNotFoundException("User not found with username or email: " + usernameOrEmail));

        // Check if user is disabled
        if (user.isDisabled()) {
            throw new DisabledException("Your account has been disabled. Please contact an administrator.");
        }

        // For simplicity, all users have a ROLE_USER authority
        // In a real application, you might want to have different roles
        return new org.springframework.security.core.userdetails.User(
                user.getUsername(),
                user.getPassword(),
                Collections.singletonList(new SimpleGrantedAuthority(user.isAdmin() ? "ROLE_ADMIN" : "ROLE_USER")));
    }
}
