package com.project.demo.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class AuthLoginResponse {
    private boolean success;
    private UserResponse user;
    private String token;
    private String message;

    public AuthLoginResponse() {}

    public AuthLoginResponse(boolean success, UserResponse user, String token, String message) {
        this.success = success;
        this.user = user;
        this.token = token;
        this.message = message;
    }

    public boolean isSuccess() { return success; }
    public void setSuccess(boolean success) { this.success = success; }
    public UserResponse getUser() { return user; }
    public void setUser(UserResponse user) { this.user = user; }
    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public static AuthLoginResponse ok(UserResponse user, String token) {
        return new AuthLoginResponse(true, user, token, null);
    }

    public static AuthLoginResponse error(String message) {
        return new AuthLoginResponse(false, null, null, message);
    }
}
