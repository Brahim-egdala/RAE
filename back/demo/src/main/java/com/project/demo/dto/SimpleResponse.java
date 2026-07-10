package com.project.demo.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class SimpleResponse {
    private boolean success;
    private String message;

    public SimpleResponse() {}

    public SimpleResponse(boolean success, String message) {
        this.success = success;
        this.message = message;
    }

    public boolean isSuccess() { return success; }
    public void setSuccess(boolean success) { this.success = success; }
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public static SimpleResponse ok() {
        return new SimpleResponse(true, null);
    }

    public static SimpleResponse ok(String message) {
        return new SimpleResponse(true, message);
    }

    public static SimpleResponse error(String message) {
        return new SimpleResponse(false, message);
    }
}
