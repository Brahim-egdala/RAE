package com.project.demo.services;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.project.demo.auth.UnauthorizedException;
import com.project.demo.auth.UserContext;
import com.project.demo.data.entity.Application;
import com.project.demo.data.entity.ApplicationTechnology;
import com.project.demo.data.entity.ApplicationTechnologyId;
import com.project.demo.data.entity.Technology;
import com.project.demo.data.entity.User;
import com.project.demo.data.repositories.ApplicationRepo;
import com.project.demo.data.repositories.ApplicationTechnologyRepo;
import com.project.demo.data.repositories.TechnologyRepo;

@Service
public class ApplicationTechnologyServices {

	private final ApplicationTechnologyRepo applicationTechnologyRepo;
	private final ApplicationRepo applicationRepo;
	private final TechnologyRepo technologyRepo;

	public ApplicationTechnologyServices(ApplicationTechnologyRepo applicationTechnologyRepo,
			ApplicationRepo applicationRepo,
			TechnologyRepo technologyRepo) {
		this.applicationTechnologyRepo = applicationTechnologyRepo;
		this.applicationRepo = applicationRepo;
		this.technologyRepo = technologyRepo;
	}

	@Transactional(readOnly = true)
	public List<ApplicationTechnology> getAll(User currentUser) {
		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			return applicationTechnologyRepo.findAll();
		}
		Long orgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
		if (orgId == null) {
			return List.of();
		}
		return applicationTechnologyRepo.findByOrganizationId(orgId);
	}

	@Transactional(readOnly = true)
	public List<ApplicationTechnology> getByApplicationId(Long applicationId, User currentUser) {
		Application app = applicationRepo.findById(applicationId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application introuvable"));
		checkAppAccess(app, currentUser);
		return applicationTechnologyRepo.findByIdApplicationId(applicationId);
	}

	@Transactional(readOnly = true)
	public List<ApplicationTechnology> getByTechnologyId(Long technologyId, User currentUser) {
		if (!UserContext.hasRole("GLOBAL_ADMIN")) {
			Long orgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
			if (orgId == null) {
				return List.of();
			}
			return applicationTechnologyRepo.findByIdTechnologyIdAndOrganizationId(technologyId, orgId);
		}
		return applicationTechnologyRepo.findByIdTechnologyId(technologyId);
	}

	@Transactional(readOnly = true)
	public ApplicationTechnology getById(Long applicationId, Long technologyId, User currentUser) {
		Application app = applicationRepo.findById(applicationId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application introuvable"));
		checkAppAccess(app, currentUser);
		ApplicationTechnologyId id = new ApplicationTechnologyId(applicationId, technologyId);
		return applicationTechnologyRepo.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
						"Relation application-technologie introuvable"));
	}

	@Transactional
	public ApplicationTechnology create(ApplicationTechnology applicationTechnology, User currentUser) {
		Long applicationId = resolveApplicationId(applicationTechnology);
		Application app = applicationRepo.findById(applicationId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application introuvable"));
		checkAppAccess(app, currentUser);
		Long technologyId = resolveTechnologyId(applicationTechnology);
		Technology tech = technologyRepo.findById(technologyId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Technology introuvable"));
		prepareRelation(applicationTechnology, app, tech);
		return applicationTechnologyRepo.save(applicationTechnology);
	}

	@Transactional
	public ApplicationTechnology update(Long applicationId, Long technologyId,
			ApplicationTechnology applicationTechnology, User currentUser) {
		Application app = applicationRepo.findById(applicationId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application introuvable"));
		checkAppAccess(app, currentUser);
		getById(applicationId, technologyId, currentUser);
		Technology tech = technologyRepo.findById(technologyId)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Technology introuvable"));
		prepareRelation(applicationTechnology, app, tech);
		return applicationTechnologyRepo.save(applicationTechnology);
	}

	@Transactional
	public void delete(Long applicationId, Long technologyId, User currentUser) {
		ApplicationTechnology applicationTechnology = getById(applicationId, technologyId, currentUser);
		applicationTechnologyRepo.delete(applicationTechnology);
	}

	private void checkAppAccess(Application app, User currentUser) {
		if (UserContext.hasRole("GLOBAL_ADMIN")) {
			return;
		}
		Long orgId = currentUser.getOrganization() != null ? currentUser.getOrganization().getId() : null;
		Long appOrgId = app.getOrganization() != null ? app.getOrganization().getId() : null;
		if (orgId == null || !orgId.equals(appOrgId)) {
			throw new UnauthorizedException("Vous ne pouvez accéder qu'aux données de votre organisation");
		}
	}

	private void prepareRelation(ApplicationTechnology applicationTechnology, Application application, Technology technology) {
		applicationTechnology.setId(new ApplicationTechnologyId(application.getId(), technology.getId()));
		applicationTechnology.setApplication(application);
		applicationTechnology.setTechnology(technology);
	}

	private Long resolveApplicationId(ApplicationTechnology applicationTechnology) {
		if (applicationTechnology.getId() != null && applicationTechnology.getId().getApplicationId() != null) {
			return applicationTechnology.getId().getApplicationId();
		}
		if (applicationTechnology.getApplication() != null && applicationTechnology.getApplication().getId() != null) {
			return applicationTechnology.getApplication().getId();
		}
		throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "applicationId est obligatoire");
	}

	private Long resolveTechnologyId(ApplicationTechnology applicationTechnology) {
		if (applicationTechnology.getId() != null && applicationTechnology.getId().getTechnologyId() != null) {
			return applicationTechnology.getId().getTechnologyId();
		}
		if (applicationTechnology.getTechnology() != null && applicationTechnology.getTechnology().getId() != null) {
			return applicationTechnology.getTechnology().getId();
		}
		throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "technologyId est obligatoire");
	}
}
