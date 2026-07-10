package com.project.demo.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.project.demo.auth.AuthSession;
import com.project.demo.dto.DashboardStats;
import com.project.demo.services.DashboardService;

@RestController
@RequestMapping("/api")
public class DashboardController {

	private final DashboardService dashboardService;
	private final AuthSession authSession;

	public DashboardController(DashboardService dashboardService, AuthSession authSession) {
		this.dashboardService = dashboardService;
		this.authSession = authSession;
	}

	@GetMapping("/stats")
	public ResponseEntity<DashboardStats> getStats(@RequestHeader("X-Auth-Token") String token) {
		return ResponseEntity.ok(dashboardService.getStats(authSession.getUser(token)));
	}
}
