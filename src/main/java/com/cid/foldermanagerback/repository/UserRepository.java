package com.cid.foldermanagerback.repository;

import com.cid.foldermanagerback.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    // custom query methods if needed
}
