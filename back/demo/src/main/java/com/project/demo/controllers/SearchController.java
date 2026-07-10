package com.project.demo.controllers;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.AuthSession;
import com.project.demo.dto.SearchResultDto;
import com.project.demo.services.SearchService;

@RestController
@RequestMapping("/api")
public class SearchController {

    private final SearchService searchService;
    private final AuthSession authSession;

    public SearchController(SearchService searchService, AuthSession authSession) {
        this.searchService = searchService;
        this.authSession = authSession;
    }

    @GetMapping("/search")
    public ResponseEntity<List<SearchResultDto>> search(
            @RequestParam String q,
            @RequestParam(required = false) Long orgId,
            @RequestParam(required = false, defaultValue = "50") int limit,
            @RequestHeader("X-Auth-Token") String token) {
        return ResponseEntity.ok(searchService.search(q, orgId, authSession.getUser(token), Math.min(limit, 100)));
    }
}
