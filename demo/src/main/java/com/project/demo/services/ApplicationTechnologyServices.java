package com.project.demo.services;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.project.demo.data.entity.Application;
import com.project.demo.data.entity.ApplicationTechnology;
import com.project.demo.data.entity.ApplicationTechnologyId;
import com.project.demo.data.entity.Technology;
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

	public List<ApplicationTechnology> getAll() {
		return applicationTechnologyRepo.findAll();
	}

	public List<ApplicationTechnology> getByApplicationId(Long applicationId) {
		return applicationTechnologyRepo.findByIdApplicationId(applicationId);
	}

	public List<ApplicationTechnology> getByTechnologyId(Long technologyId) {
		return applicationTechnologyRepo.findByIdTechnologyId(technologyId);
	}

	public ApplicationTechnology getById(Long applicationId, Long technologyId) {
		ApplicationTechnologyId id = new ApplicationTechnologyId(applicationId, technologyId);
		return applicationTechnologyRepo.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
						"Relation application-technologie introuvable"));
	}

	public ApplicationTechnology create(ApplicationTechnology applicationTechnology) {
		Long applicationId = resolveApplicationId(applicationTechnology);
		Long technologyId = resolveTechnologyId(applicationTechnology);
		prepareRelation(applicationTechnology, applicationId, technologyId);
		return applicationTechnologyRepo.save(applicationTechnology);
	}

	public ApplicationTechnology update(Long applicationId, Long technologyId,
			ApplicationTechnology applicationTechnology) {
		getById(applicationId, technologyId);
		prepareRelation(applicationTechnology, applicationId, technologyId);
		return applicationTechnologyRepo.save(applicationTechnology);
	}

	public void delete(Long applicationId, Long technologyId) {
		ApplicationTechnology applicationTechnology = getById(applicationId, technologyId);
		applicationTechnologyRepo.delete(applicationTechnology);
	}

	private void prepareRelation(ApplicationTechnology applicationTechnology, Long applicationId, Long technologyId) {
		Application application = applicationRepo.findById(applicationId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Application introuvable"));
		Technology technology = technologyRepo.findById(technologyId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Technology introuvable"));

		applicationTechnology.setId(new ApplicationTechnologyId(applicationId, technologyId));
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
