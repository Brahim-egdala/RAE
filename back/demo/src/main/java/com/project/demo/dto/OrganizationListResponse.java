package com.project.demo.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class OrganizationListResponse {
    private boolean success;
    private List<OrganizationResponse> organizations;
    private Integer page;
    private Integer size;
    private Long totalElements;
    private Integer totalPages;

    public OrganizationListResponse() {}

    public OrganizationListResponse(boolean success, List<OrganizationResponse> organizations) {
        this.success = success;
        this.organizations = organizations;
    }

    public OrganizationListResponse(boolean success, List<OrganizationResponse> organizations, Integer page, Integer size, Long totalElements, Integer totalPages) {
        this.success = success;
        this.organizations = organizations;
        this.page = page;
        this.size = size;
        this.totalElements = totalElements;
        this.totalPages = totalPages;
    }

    public boolean isSuccess() { return success; }
    public void setSuccess(boolean success) { this.success = success; }
    public List<OrganizationResponse> getOrganizations() { return organizations; }
    public void setOrganizations(List<OrganizationResponse> organizations) { this.organizations = organizations; }
    public Integer getPage() { return page; }
    public void setPage(Integer page) { this.page = page; }
    public Integer getSize() { return size; }
    public void setSize(Integer size) { this.size = size; }
    public Long getTotalElements() { return totalElements; }
    public void setTotalElements(Long totalElements) { this.totalElements = totalElements; }
    public Integer getTotalPages() { return totalPages; }
    public void setTotalPages(Integer totalPages) { this.totalPages = totalPages; }
}
