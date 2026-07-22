package com.project.demo.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class UsersListResponse {
    private boolean success;
    private List<UserResponse> users;
    private Integer page;
    private Integer size;
    private Long totalElements;
    private Integer totalPages;

    public UsersListResponse() {}

    public UsersListResponse(boolean success, List<UserResponse> users) {
        this.success = success;
        this.users = users;
    }

    public UsersListResponse(boolean success, List<UserResponse> users, Integer page, Integer size, Long totalElements, Integer totalPages) {
        this.success = success;
        this.users = users;
        this.page = page;
        this.size = size;
        this.totalElements = totalElements;
        this.totalPages = totalPages;
    }

    public boolean isSuccess() { return success; }
    public void setSuccess(boolean success) { this.success = success; }
    public List<UserResponse> getUsers() { return users; }
    public void setUsers(List<UserResponse> users) { this.users = users; }
    public Integer getPage() { return page; }
    public void setPage(Integer page) { this.page = page; }
    public Integer getSize() { return size; }
    public void setSize(Integer size) { this.size = size; }
    public Long getTotalElements() { return totalElements; }
    public void setTotalElements(Long totalElements) { this.totalElements = totalElements; }
    public Integer getTotalPages() { return totalPages; }
    public void setTotalPages(Integer totalPages) { this.totalPages = totalPages; }
}
