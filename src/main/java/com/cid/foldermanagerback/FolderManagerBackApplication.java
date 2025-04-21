package com.cid.foldermanagerback;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@SpringBootApplication
@EnableJpaAuditing
public class FolderManagerBackApplication {

    public static void main(String[] args) {
        // Set system property to enable Swagger UI
        System.setProperty("springdoc.swagger-ui.enabled", "true");
        SpringApplication.run(FolderManagerBackApplication.class, args);
    }

}
