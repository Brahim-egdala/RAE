package com.project.demo.services;

import java.util.Arrays;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.project.demo.auth.UnauthorizedException;
import com.project.demo.auth.UserContext;
import com.project.demo.data.entity.Application;
import com.project.demo.data.entity.OperatingSystem;
import com.project.demo.data.entity.Organization;
import com.project.demo.data.entity.User;
import com.project.demo.data.repositories.ApplicationRepo;
import com.project.demo.data.repositories.DependencyRepository;
import com.project.demo.data.repositories.OperatingSystemRepo;
import com.project.demo.data.repositories.OrganizationRepository;
import com.project.demo.dto.ApplicationDto;
import com.project.demo.dto.ApplicationDto.TechnologyInfo;
import com.project.demo.dto.ApplicationRequest;
import com.project.demo.exception.ResourceConflictException;

import jakarta.persistence.EntityNotFoundException;

@Service
public class ApplicationServices {

	private final ApplicationRepo applicationRepo;
	private final OrganizationRepository organizationRepository;
	private final OperatingSystemRepo operatingSystemRepo;
	private final NotificationService notificationService;
	private final FileStorageService fileStorageService;
	private final DependencyRepository dependencyRepository;

	public ApplicationServices(ApplicationRepo applicationRepo, OrganizationRepository organizationRepository, OperatingSystemRepo operatingSystemRepo, NotificationService notificationService, FileStorageService fileStorageService, DependencyRepository dependencyRepository) {
		this.applicationRepo = applicationRepo;
		this.organizationRepository = organizationRepository;
		this.operatingSystemRepo = operatingSystemRepo;
		this.notificationService = notificationService;
		this.fileStorageService = fileStorageService;
		this.dependencyRepository = dependencyRepository;
	}

	@Transactional(readOnly = true)
	public List<ApplicationDto> getAll(User currentUser) {
		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			return applicationRepo.findAll().stream()
				.map(this::toDto)
				.toList();
		}
		Long orgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
		if (orgId == null) {
			return List.of();
		}
		return applicationRepo.findByOrganizationId(orgId).stream()
			.map(this::toDto)
			.toList();
	}

	@Transactional(readOnly = true)
	public Page<ApplicationDto> getAll(User currentUser, Pageable pageable) {
		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			return applicationRepo.findAll(pageable).map(this::toDto);
		}
		Long orgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
		if (orgId == null) {
			return Page.empty();
		}
		return applicationRepo.findByOrganizationId(orgId, pageable).map(this::toDto);
	}

	@Transactional(readOnly = true)
	public List<ApplicationDto> getAllApplications() {
		return applicationRepo.findAll().stream()
			.map(this::toDto)
			.toList();
	}

	@Transactional(readOnly = true)
	public ApplicationDto getById(Long id, User currentUser) {
		ApplicationDto appDto = applicationRepo.findById(id)
			.map(this::toDto)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application introuvable"));

		Long appOrgId = appDto.organizationId();
		if (!UserContext.hasRole("GLOBAL_ADMIN")) {
			Long userOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			if (userOrgId == null || !userOrgId.equals(appOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez voir que les applications de votre organisation");
			}
		}
		return appDto;
	}

	@Transactional(readOnly = true)
	public List<ApplicationDto> findByOrganizationId(Long orgId, User currentUser) {
		if (!UserContext.hasRole("GLOBAL_ADMIN")) {
			Long userOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			if (userOrgId == null || !userOrgId.equals(orgId)) {
				throw new UnauthorizedException("Vous ne pouvez voir que les applications de votre organisation");
			}
		}
		return applicationRepo.findByOrganizationId(orgId).stream()
			.map(this::toDto)
			.toList();
	}

	@Transactional(readOnly = true)
	public Page<ApplicationDto> findByOrganizationId(Long orgId, User currentUser, Pageable pageable) {
		if (!UserContext.hasRole("GLOBAL_ADMIN")) {
			Long userOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			if (userOrgId == null || !userOrgId.equals(orgId)) {
				throw new UnauthorizedException("Vous ne pouvez voir que les applications de votre organisation");
			}
		}
		return applicationRepo.findByOrganizationId(orgId, pageable).map(this::toDto);
	}

	@Transactional
	public Application create(ApplicationRequest request, User currentUser) {
		if (applicationRepo.existsByCode(request.code())) {
			throw new ResourceConflictException("Le code application " + request.code() + " existe déjà.");
		}
		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			Application application = toEntity(request);
			application.setId(null);
			return applicationRepo.save(application);
		}
		if (UserContext.hasRole("ORGANIZATION_ADMIN")) {
			Long userOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			if (userOrgId == null || !userOrgId.equals(request.organizationId())) {
				throw new UnauthorizedException("Vous ne pouvez créer des applications que pour votre organisation");
			}
			Application application = toEntity(request);
			application.setId(null);
			return applicationRepo.save(application);
		}
		if (UserContext.hasRole("USER")) {
			if ("READ_ONLY".equals(currentUser.getPermission())) {
				throw new UnauthorizedException("Vous n'avez pas les droits d'écriture");
			}
			Long userOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			if (userOrgId == null || !userOrgId.equals(request.organizationId())) {
				throw new UnauthorizedException("Vous ne pouvez créer des applications que pour votre organisation");
			}
			Application application = toEntity(request);
			application.setId(null);
			Application saved = applicationRepo.save(application);
			notificationService.createNotification(userOrgId,
				"L'utilisateur " + currentUser.getFullName() + " a créé l'application \"" + saved.getName() + "\".");
			return saved;
		}
		throw new UnauthorizedException("Accès refusé");
	}

	@Transactional
	public Application update(Long id, ApplicationRequest request, User currentUser) {
		Application existing = applicationRepo.findById(id)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application introuvable"));

		Long appOrgId = existing.getOrganization() != null ? existing.getOrganization().getId() : null;

		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			Application application = toEntity(request);
			application.setId(id);
			return applicationRepo.save(application);
		}
		if (UserContext.hasRole("ORGANIZATION_ADMIN")) {
			Long userOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			if (userOrgId == null || !userOrgId.equals(appOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez modifier que les applications de votre organisation");
			}
			Application application = toEntity(request);
			application.setId(id);
			return applicationRepo.save(application);
		}
		if (UserContext.hasRole("USER")) {
			if ("READ_ONLY".equals(currentUser.getPermission())) {
				throw new UnauthorizedException("Vous n'avez pas les droits d'écriture");
			}
			Long userOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			if (userOrgId == null || !userOrgId.equals(appOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez modifier que les applications de votre organisation");
			}
			Application application = toEntity(request);
			application.setId(id);
			Application saved = applicationRepo.save(application);
			notificationService.createNotification(userOrgId,
				"L'utilisateur " + currentUser.getFullName() + " a modifié l'application \"" + saved.getName() + "\".");
			return saved;
		}
		throw new UnauthorizedException("Accès refusé");
	}

	@Transactional
	public void delete(Long id, User currentUser) {
		Application application = applicationRepo.findById(id)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application introuvable"));

		if (dependencyRepository.existsByTargetApplicationId(id)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT,
				"Cette application ne peut pas être supprimée car elle est requise par une autre application.");
		}

		String logoUrl = application.getLogoUrl();

		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			cleanupDependencies(id);
			applicationRepo.delete(application);
			fileStorageService.deleteLogo(logoUrl);
			return;
		}
		if (UserContext.hasRole("ORGANIZATION_ADMIN")) {
			Long userOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			Long appOrgId = application.getOrganization() != null ? application.getOrganization().getId() : null;
			if (userOrgId == null || !userOrgId.equals(appOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez supprimer que les applications de votre organisation");
			}
			cleanupDependencies(id);
			applicationRepo.delete(application);
			fileStorageService.deleteLogo(logoUrl);
			return;
		}
		if (UserContext.hasRole("USER") && "VIEW_AND_EDIT".equals(currentUser.getPermission())) {
			Long userOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			Long appOrgId = application.getOrganization() != null ? application.getOrganization().getId() : null;
			if (userOrgId == null || !userOrgId.equals(appOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez supprimer que les applications de votre organisation");
			}
			cleanupDependencies(id);
			applicationRepo.delete(application);
			fileStorageService.deleteLogo(logoUrl);
			return;
		}
		throw new UnauthorizedException("Accès refusé");
	}

	private void cleanupDependencies(Long appId) {
		dependencyRepository.findBySourceApplicationId(appId).forEach(d -> dependencyRepository.delete(d));
		dependencyRepository.findByTargetApplicationId(appId).forEach(d -> dependencyRepository.delete(d));
	}

	@Transactional
	public String updateLogo(Long id, User currentUser, org.springframework.web.multipart.MultipartFile file) {
		Application application = applicationRepo.findById(id)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application introuvable"));

		Long appOrgId = application.getOrganization() != null ? application.getOrganization().getId() : null;

		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			String oldLogo = application.getLogoUrl();
			String newLogo = fileStorageService.storeLogo(file, id);
			application.setLogoUrl(newLogo);
			applicationRepo.save(application);
			fileStorageService.deleteLogo(oldLogo);
			return newLogo;
		}
		if (UserContext.hasRole("ORGANIZATION_ADMIN")) {
			Long userOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			if (userOrgId == null || !userOrgId.equals(appOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez modifier que les applications de votre organisation");
			}
			String oldLogo = application.getLogoUrl();
			String newLogo = fileStorageService.storeLogo(file, id);
			application.setLogoUrl(newLogo);
			applicationRepo.save(application);
			fileStorageService.deleteLogo(oldLogo);
			return newLogo;
		}
		if (UserContext.hasRole("USER")) {
			if ("READ_ONLY".equals(currentUser.getPermission())) {
				throw new UnauthorizedException("Vous n'avez pas les droits d'écriture");
			}
			Long userOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			if (userOrgId == null || !userOrgId.equals(appOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez modifier que les applications de votre organisation");
			}
			String oldLogo = application.getLogoUrl();
			String newLogo = fileStorageService.storeLogo(file, id);
			application.setLogoUrl(newLogo);
			Application saved = applicationRepo.save(application);
			fileStorageService.deleteLogo(oldLogo);
			notificationService.createNotification(userOrgId,
				"L'utilisateur " + currentUser.getFullName() + " a modifié le logo de l'application \"" + saved.getName() + "\".");
			return newLogo;
		}
		throw new UnauthorizedException("Accès refusé");
	}

	@Transactional
	public void removeLogo(Long id, User currentUser) {
		Application application = applicationRepo.findById(id)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application introuvable"));

		Long appOrgId = application.getOrganization() != null ? application.getOrganization().getId() : null;

		String logoUrl = application.getLogoUrl();

		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			application.setLogoUrl(null);
			applicationRepo.save(application);
			fileStorageService.deleteLogo(logoUrl);
			return;
		}
		if (UserContext.hasRole("ORGANIZATION_ADMIN")) {
			Long userOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			if (userOrgId == null || !userOrgId.equals(appOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez modifier que les applications de votre organisation");
			}
			application.setLogoUrl(null);
			applicationRepo.save(application);
			fileStorageService.deleteLogo(logoUrl);
			return;
		}
		if (UserContext.hasRole("USER")) {
			if ("READ_ONLY".equals(currentUser.getPermission())) {
				throw new UnauthorizedException("Vous n'avez pas les droits d'écriture");
			}
			Long userOrgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			if (userOrgId == null || !userOrgId.equals(appOrgId)) {
				throw new UnauthorizedException("Vous ne pouvez modifier que les applications de votre organisation");
			}
			application.setLogoUrl(null);
			applicationRepo.save(application);
			fileStorageService.deleteLogo(logoUrl);
			return;
		}
		throw new UnauthorizedException("Accès refusé");
	}

	@Transactional(readOnly = true)
	public Page<ApplicationDto> search(String q, User currentUser, Pageable pageable) {
		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			return applicationRepo.findByNameContainingIgnoreCase(q, pageable).map(this::toDto);
		}
		Long orgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
		if (orgId == null) {
			return Page.empty();
		}
		return applicationRepo.findByOrganizationIdAndNameContainingIgnoreCase(orgId, q, pageable).map(this::toDto);
	}

	@Transactional(readOnly = true)
	public ApplicationDto toDto(Application app) {
		return new ApplicationDto(
			app.getId(),
			app.getName(),
			app.getDescription(),
			app.getStatus(),
			app.getHostingEnvironment(),
			app.getStartDate(),
			app.getCriticality(),
			app.getCode(),
			app.getProductionDate(),
			app.getLogoUrl(),
			app.getOrganization() != null ? app.getOrganization().getId() : null,
			app.getOrganization() != null ? app.getOrganization().getName() : null,
			app.getOperatingSystem() != null ? app.getOperatingSystem().getId() : null,
			app.getOperatingSystem() != null ? app.getOperatingSystem().getName() : null,
			parseTechnologies(app.getTechnologies()),
			app.getDependencies()
		);
	}

	private List<TechnologyInfo> parseTechnologies(String technologies) {
		if (technologies == null || technologies.isBlank()) return List.of();
		return Arrays.stream(technologies.split("\\r?\\n|,"))
			.map(String::trim)
			.filter(s -> !s.isEmpty())
			.map(s -> new TechnologyInfo(s, ""))
			.toList();
	}

	private Application toEntity(ApplicationRequest request) {
		Organization organization = organizationRepository.findById(request.organizationId())
			.orElseThrow(() -> new EntityNotFoundException("Organisation introuvable avec l'identifiant : " + request.organizationId()));

		Application application = new Application();
		application.setName(request.name());
		application.setDescription(request.description());
		application.setStatus(request.status());
		application.setHostingEnvironment(request.hostingEnvironment());
		application.setStartDate(request.startDate());
		application.setCriticality(request.criticality());
		application.setCode(request.code());
		application.setProductionDate(request.productionDate());
		application.setLogoUrl(request.logoUrl());
		application.setOrganization(organization);
		application.setTechnologies(request.technologies());
		application.setDependencies(request.dependencies());

		if (request.operatingSystemId() != null) {
			OperatingSystem operatingSystem = operatingSystemRepo.findById(request.operatingSystemId())
				.orElseThrow(() -> new EntityNotFoundException("Système d'exploitation introuvable avec l'identifiant : " + request.operatingSystemId()));
			application.setOperatingSystem(operatingSystem);
		}
		return application;
	}
}
