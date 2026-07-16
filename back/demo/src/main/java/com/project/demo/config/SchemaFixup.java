package com.project.demo.config;

import javax.sql.DataSource;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class SchemaFixup implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(SchemaFixup.class);
    private final DataSource dataSource;

    public SchemaFixup(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @Override
    public void run(String... args) throws Exception {
        try (var conn = dataSource.getConnection();
             var stmt = conn.createStatement()) {
            stmt.execute("ALTER TABLE public.users ALTER COLUMN role DROP NOT NULL");
            log.info("Schema fix: made users.role nullable");
        } catch (Exception e) {
            log.info("Schema fix (already applied): {}", e.getMessage());
        }
    }
}
