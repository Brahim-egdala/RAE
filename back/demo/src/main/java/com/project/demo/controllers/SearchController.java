package com.project.demo.controllers;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.UserContext;
import com.project.demo.dto.SearchResultDto;
import com.project.demo.services.SearchService;

@RestController
@RequestMapping("/api")
public class SearchController {

    private final SearchService searchService;

    public SearchController(SearchService searchService) {
        this.searchService = searchService;
    }

    @GetMapping("/search")
    public ResponseEntity<List<SearchResultDto>> search(
            @RequestParam String q,
            @RequestParam(required = false) Long orgId,
            @RequestParam(required = false, defaultValue = "50") int limit) {
        return ResponseEntity.ok(searchService.search(q, orgId, UserContext.currentUser(), Math.min(limit, 100)));
    }
}
