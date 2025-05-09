package com.cid.foldermanagerback.repository;

import com.cid.foldermanagerback.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);
    
    /**
     * Resets the users_id_seq to the next available ID
     * This is needed when manual inserts have been made while the application is running
     */
    @Query(value = "SELECT setval('public.users_id_seq', COALESCE((SELECT MAX(id) FROM public.users), 0), true)", nativeQuery = true)
    void resetUserIdSequence();
}
