package com.project.demo.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import com.project.demo.services.KeycloakAdminService;

@Component
public class KeycloakConfigRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(KeycloakConfigRunner.class);

    private final KeycloakAdminService keycloakAdminService;

    public KeycloakConfigRunner(KeycloakAdminService keycloakAdminService) {
        this.keycloakAdminService = keycloakAdminService;
    }

    @Override
    public void run(String... args) {
        try {
            keycloakAdminService.enableResetPassword();
            keycloakAdminService.clearPasswordPolicy();
            log.info("Keycloak realm 'rae' configured: resetPasswordAllowed = true, passwordPolicy cleared");
        } catch (Exception e) {
            log.warn("Could not configure Keycloak realm (Keycloak may not be running yet): {}", e.getMessage());
        }
    }
}
