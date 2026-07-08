package com.project.demo.controllers;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.data.entity.Application;
import com.project.demo.dto.ApplicationRequest;
import com.project.demo.services.ApplicaationServices;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/applications")
public class ApplicationController {

    private final ApplicaationServices applicaationServices;

    public ApplicationController(ApplicaationServices applicaationServices) {
        this.applicaationServices = applicaationServices;
    }

    @GetMapping
    public List<Application> getAll() {
        return applicaationServices.getAll();
    }

    @GetMapping("/{id}")
    public Application getById(@PathVariable Long id) {
        return applicaationServices.getById(id);
    }

    @PostMapping
    public ResponseEntity<Application> create(@Valid @RequestBody ApplicationRequest request) {
        Application createdApplication = applicaationServices.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdApplication);
    }

    @PutMapping("/{id}")
    public Application update(@PathVariable Long id, @Valid @RequestBody ApplicationRequest request) {
        return applicaationServices.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        applicaationServices.delete(id);
        return ResponseEntity.noContent().build();
    }
}
