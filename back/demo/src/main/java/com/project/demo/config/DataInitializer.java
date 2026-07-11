package com.project.demo.config;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.project.demo.data.entity.Application;
import com.project.demo.data.entity.DependencyType;
import com.project.demo.data.entity.OperatingSystem;
import com.project.demo.data.entity.Organization;
import com.project.demo.data.entity.Technology;
import com.project.demo.data.entity.User;
import com.project.demo.data.repositories.ApplicationRepo;
import com.project.demo.data.repositories.DependencyTypeRepository;
import com.project.demo.data.repositories.OperatingSystemRepo;
import com.project.demo.data.repositories.OrganizationRepository;
import com.project.demo.data.repositories.TechnologyRepo;
import com.project.demo.data.repositories.UserRepository;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private static final String ADMIN_EMAIL = "admin@rae.gov.mr";
    private static final String ADMIN_RAW_PASSWORD = System.getenv("ADMIN_PASSWORD") != null ? System.getenv("ADMIN_PASSWORD") : "Admin123!";
    private static final String ADMIN_NAME = "Administrateur Global RAE";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final OrganizationRepository organizationRepository;
    private final OperatingSystemRepo operatingSystemRepo;
    private final TechnologyRepo technologyRepo;
    private final DependencyTypeRepository dependencyTypeRepository;
    private final ApplicationRepo applicationRepo;

    public DataInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder,
            OrganizationRepository organizationRepository, OperatingSystemRepo operatingSystemRepo,
            TechnologyRepo technologyRepo, DependencyTypeRepository dependencyTypeRepository,
            ApplicationRepo applicationRepo) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.organizationRepository = organizationRepository;
        this.operatingSystemRepo = operatingSystemRepo;
        this.technologyRepo = technologyRepo;
        this.dependencyTypeRepository = dependencyTypeRepository;
        this.applicationRepo = applicationRepo;
    }

    @Override
    public void run(String... args) {
        long globalAdminCount = userRepository.findByRole("GLOBAL_ADMIN").size();

        if (globalAdminCount > 1) {
            log.warn("Il y a {} comptes GLOBAL_ADMIN. Un seul est autorisé.", globalAdminCount);
        }

        if (!userRepository.existsByEmail(ADMIN_EMAIL)) {
            User admin = User.builder()
                    .fullName(ADMIN_NAME)
                    .email(ADMIN_EMAIL)
                    .password(passwordEncoder.encode(ADMIN_RAW_PASSWORD))
                    .role("GLOBAL_ADMIN")
                    .permission(null)
                    .organization(null)
                    .build();

            userRepository.save(admin);

            log.info("============================================================");
            log.info("  DEFAULT GLOBAL ADMIN USER CREATED");
            log.info("  Email:    {}", ADMIN_EMAIL);
            log.info("  Role:     GLOBAL_ADMIN");
            log.info("============================================================");
        } else {
            User admin = userRepository.findByEmailIgnoreCase(ADMIN_EMAIL).orElse(null);
            if (admin != null && !passwordEncoder.matches(ADMIN_RAW_PASSWORD, admin.getPassword())) {
                admin.setPassword(passwordEncoder.encode(ADMIN_RAW_PASSWORD));
                userRepository.save(admin);
                log.info("Mot de passe administrateur réinitialisé à la valeur par défaut");
            }
        }

        seedOperatingSystems();
        seedTechnologies();
        seedDependencyTypes();
        seedOrganizationAndUsers();
        seedApplications();
    }

    private void seedOperatingSystems() {
        if (operatingSystemRepo.count() > 0) return;

        List<OperatingSystem> oss = List.of(
            OperatingSystem.builder().name("Windows Server 2019").type("Windows").build(),
            OperatingSystem.builder().name("Windows Server 2022").type("Windows").build(),
            OperatingSystem.builder().name("Ubuntu 22.04").type("Linux").build(),
            OperatingSystem.builder().name("Ubuntu 24.04").type("Linux").build(),
            OperatingSystem.builder().name("Red Hat Enterprise Linux 8").type("Linux").build(),
            OperatingSystem.builder().name("Red Hat Enterprise Linux 9").type("Linux").build(),
            OperatingSystem.builder().name("Debian 12").type("Linux").build(),
            OperatingSystem.builder().name("macOS Sonoma").type("macOS").build()
        );
        operatingSystemRepo.saveAll(oss);
        log.info("Seeded {} operating systems", oss.size());
    }

    private void seedTechnologies() {
        if (technologyRepo.count() > 0) return;

        List<Technology> techs = List.of(
            Technology.builder().name("Java").build(),
            Technology.builder().name("Spring Boot").build(),
            Technology.builder().name("Angular").build(),
            Technology.builder().name("React").build(),
            Technology.builder().name("Vue.js").build(),
            Technology.builder().name("PostgreSQL").build(),
            Technology.builder().name("MySQL").build(),
            Technology.builder().name("Docker").build(),
            Technology.builder().name("Kubernetes").build(),
            Technology.builder().name("Python").build(),
            Technology.builder().name("Node.js").build(),
            Technology.builder().name(".NET").build()
        );
        technologyRepo.saveAll(techs);
        log.info("Seeded {} technologies", techs.size());
    }

    private void seedDependencyTypes() {
        if (dependencyTypeRepository.count() > 0) return;

        List<DependencyType> types = List.of(
            DependencyType.builder().type("API REST").build(),
            DependencyType.builder().type("Base de données").build(),
            DependencyType.builder().type("Service LDAP").build(),
            DependencyType.builder().type("Message Queue").build(),
            DependencyType.builder().type("Authentification").build(),
            DependencyType.builder().type("Stockage Fichier").build()
        );
        dependencyTypeRepository.saveAll(types);
        log.info("Seeded {} dependency types", types.size());
    }

    private void seedOrganizationAndUsers() {
        if (organizationRepository.count() > 0) return;

        Organization org = Organization.builder()
                .name("Organisation de Test")
                .description("Organisation créée pour le développement et les tests")
                .active(true)
                .build();
        organizationRepository.save(org);
        log.info("Created organization: {}", org.getName());

        if (!userRepository.existsByEmail("user@test.com")) {
            User orgAdmin = User.builder()
                    .fullName("Admin Organisation Test")
                    .email("adminorg@test.com")
                    .password(passwordEncoder.encode("Password123!"))
                    .role("ORGANIZATION_ADMIN")
                    .permission(null)
                    .organization(org)
                    .build();
            userRepository.save(orgAdmin);

            User regularUser = User.builder()
                    .fullName("Utilisateur Test")
                    .email("user@test.com")
                    .password(passwordEncoder.encode("Password123!"))
                    .role("USER")
                    .permission("VIEW_AND_EDIT")
                    .organization(org)
                    .build();
            userRepository.save(regularUser);

            log.info("Test users created for org: {}", org.getName());
        }
    }

    private void seedApplications() {
        if (applicationRepo.count() > 0) return;

        Organization org = organizationRepository.findAll().get(0);
        List<OperatingSystem> oss = operatingSystemRepo.findAll();
        OperatingSystem defaultOs = oss.isEmpty() ? null : oss.get(0);

        List<Application> apps = List.of(
            Application.builder()
                .name("Système de Gestion des Ressources Humaines")
                .description("Application de gestion des employés, paie et congés")
                .code("SGRH-001")
                .status("PRODUCTION")
                .criticality("HAUTE")
                .hostingEnvironment("On-Premise")
                .organization(org)
                .operatingSystem(defaultOs)
                .productionDate(java.time.LocalDate.of(2023, 6, 15))
                .build(),
            Application.builder()
                .name("Portail Citoyen")
                .description("Portail web pour les services administratifs en ligne")
                .code("PC-002")
                .status("PRODUCTION")
                .criticality("HAUTE")
                .hostingEnvironment("Cloud")
                .organization(org)
                .operatingSystem(defaultOs)
                .startDate(java.time.LocalDate.of(2024, 1, 10))
                .build(),
            Application.builder()
                .name("Application de Gestion Financière")
                .description("Gestion budgétaire et comptable de l'organisation")
                .code("GFC-003")
                .status("PRODUCTION")
                .criticality("HAUTE")
                .hostingEnvironment("On-Premise")
                .organization(org)
                .operatingSystem(defaultOs)
                .build(),
            Application.builder()
                .name("Système de Messagerie Interne")
                .description("Plateforme de communication interne entre services")
                .code("SMI-004")
                .status("DEVELOPPEMENT")
                .criticality("MOYENNE")
                .hostingEnvironment("Cloud")
                .organization(org)
                .startDate(java.time.LocalDate.of(2025, 9, 1))
                .build(),
            Application.builder()
                .name("Registre des Applications et Services")
                .description("Référentiel central des applications de l'état")
                .code("RAE-000")
                .status("PRODUCTION")
                .criticality("HAUTE")
                .hostingEnvironment("Cloud")
                .organization(org)
                .operatingSystem(defaultOs)
                .productionDate(java.time.LocalDate.of(2024, 3, 20))
                .build()
        );
        applicationRepo.saveAll(apps);
        log.info("Seeded {} applications", apps.size());
    }
}
