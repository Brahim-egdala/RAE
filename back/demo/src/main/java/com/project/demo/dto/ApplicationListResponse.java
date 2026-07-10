package com.project.demo.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApplicationListResponse {
    private boolean success;
    private List<ApplicationDto> applications;
    private Integer page;
    private Integer size;
    private Long totalElements;
    private Integer totalPages;

    public ApplicationListResponse() {}

    public ApplicationListResponse(boolean success, List<ApplicationDto> applications) {
        this.success = success;
        this.applications = applications;
    }

    public ApplicationListResponse(boolean success, List<ApplicationDto> applications, Integer page, Integer size, Long totalElements, Integer totalPages) {
        this.success = success;
        this.applications = applications;
        this.page = page;
        this.size = size;
        this.totalElements = totalElements;
        this.totalPages = totalPages;
    }

    public boolean isSuccess() { return success; }
    public void setSuccess(boolean success) { this.success = success; }
    public List<ApplicationDto> getApplications() { return applications; }
    public void setApplications(List<ApplicationDto> applications) { this.applications = applications; }
    public Integer getPage() { return page; }
    public void setPage(Integer page) { this.page = page; }
    public Integer getSize() { return size; }
    public void setSize(Integer size) { this.size = size; }
    public Long getTotalElements() { return totalElements; }
    public void setTotalElements(Long totalElements) { this.totalElements = totalElements; }
    public Integer getTotalPages() { return totalPages; }
    public void setTotalPages(Integer totalPages) { this.totalPages = totalPages; }
}
