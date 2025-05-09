package com.cid.foldermanagerback.config;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Automatically resets database sequences at application startup
 * to ensure they're always synchronized with the max IDs in the tables
 */
@Component
public class SequenceInitializer {
    
    private static final Logger logger = LoggerFactory.getLogger(SequenceInitializer.class);
    
    @Autowired
    private JdbcTemplate jdbcTemplate;
    
    /**
     * Called after dependency injection is complete to initialize sequences
     */
    @PostConstruct
    public void initializeSequences() {
        logger.info("Initializing database sequences...");
        try {
            // Reset users_id_seq to match the max ID in users table
            String sql = "SELECT setval('public.users_id_seq', COALESCE((SELECT MAX(id) FROM public.users), 0), true)";
            
            // Execute the sequence reset
            jdbcTemplate.execute(sql);
            
            // Add more sequence resets here for other tables if needed
            // Example: jdbcTemplate.execute("SELECT setval('public.other_table_id_seq', (SELECT MAX(id) FROM public.other_table), true)");
            
            logger.info("Database sequences initialized successfully");
        } catch (Exception e) {
            logger.error("Failed to initialize database sequences", e);
        }
    }
} 