package com.project.demo.dto;

import java.util.List;

public record SearchResponse(
    List<SearchResultDto> results
) {}