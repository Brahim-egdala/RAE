package com.project.demo.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.UserContext;
import com.project.demo.dto.DashboardStats;
import com.project.demo.services.DashboardService;

@RestController
@RequestMapping("/api")
public class DashboardController {

	private final DashboardService dashboardService;

	public DashboardController(DashboardService dashboardService) {
		this.dashboardService = dashboardService;
	}

	@GetMapping("/stats")
	public ResponseEntity<DashboardStats> getStats() {
		return ResponseEntity.ok(dashboardService.getStats(UserContext.currentUser()));
	}
}
