package com.project.demo.dto;

import java.time.LocalDate;
import java.util.List;

public record ApplicationDto(
    Long id,
    String name,
    String description,
    String status,
    String hostingEnvironment,
    LocalDate startDate,
    String criticality,
    String code,
    LocalDate productionDate,
    String logoUrl,
    Long organizationId,
    String organizationName,
    Long operatingSystemId,
    String operatingSystemName,
    List<TechnologyInfo> technologies,
    String dependencies
) {
    public record TechnologyInfo(String name, String version) {}
}