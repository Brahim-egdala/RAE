package com.project.demo.services;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.demo.auth.UserContext;
import com.project.demo.data.entity.User;
import com.project.demo.data.repositories.ApplicationRepo;
import com.project.demo.dto.SearchResultDto;

@Service
@Transactional(readOnly = true)
public class SearchService {

    private final ApplicationRepo applicationRepo;

    public SearchService(ApplicationRepo applicationRepo) {
        this.applicationRepo = applicationRepo;
    }

    public List<SearchResultDto> search(String q, Long orgId, User currentUser) {
        return search(q, orgId, currentUser, 50);
    }

    public List<SearchResultDto> search(String q, Long orgId, User currentUser, int limit) {
        Long effectiveOrgId = orgId;
        if (!UserContext.hasRole("GLOBAL_ADMIN")) {
            effectiveOrgId = currentUser.getOrganization() != null
                ? currentUser.getOrganization().getId()
                : null;
            if (effectiveOrgId == null) {
                return List.of();
            }
        }

        String query = "%" + q.toLowerCase() + "%";
        List<Object[]> results;
        if (effectiveOrgId != null) {
            results = applicationRepo.searchByOrg(effectiveOrgId, query);
        } else {
            results = applicationRepo.searchAll(query);
        }

        return results.stream()
            .limit(limit)
            .map(row -> new SearchResultDto(
                ((Number) row[0]).longValue(),
                (String) row[1],
                "application",
                (String) row[2],
                row[3] != null ? ((Number) row[3]).longValue() : null,
                (String) row[4]
            ))
            .toList();
    }
}
