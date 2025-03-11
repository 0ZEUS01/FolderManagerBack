package com.cid.foldermanagerback;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@SpringBootApplication
@EnableJpaAuditing
public class FolderManagerBackApplication {

    public static void main(String[] args) {
        SpringApplication.run(FolderManagerBackApplication.class, args);
    }

}
