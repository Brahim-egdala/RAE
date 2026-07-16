package com.project.demo.services;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;

@Service
public class KeycloakAdminService {

	private static final String MASTER_REALM = "master";
	private static final String CLIENT_ID = "admin-cli";

	private final String keycloakUrl;
	private final String realm;
	private final String adminUsername;
	private final String adminPassword;
	private final HttpClient httpClient;
	private final ObjectMapper objectMapper;

	public KeycloakAdminService(
			@Value("${keycloak.admin.url:http://localhost:8080}") String keycloakUrl,
			@Value("${keycloak.admin.realm:rae}") String realm,
			@Value("${keycloak.admin.username:admin}") String adminUsername,
			@Value("${keycloak.admin.password:admin}") String adminPassword) {
		this.keycloakUrl = keycloakUrl;
		this.realm = realm;
		this.adminUsername = adminUsername;
		this.adminPassword = adminPassword;
		this.httpClient = HttpClient.newHttpClient();
		this.objectMapper = new ObjectMapper();
	}

	private String getAdminToken() {
		try {
			String body = "client_id=" + CLIENT_ID
				+ "&username=" + adminUsername
				+ "&password=" + adminPassword
				+ "&grant_type=password";
			HttpRequest request = HttpRequest.newBuilder()
				.uri(URI.create(keycloakUrl + "/realms/" + MASTER_REALM + "/protocol/openid-connect/token"))
				.header("Content-Type", "application/x-www-form-urlencoded")
				.POST(HttpRequest.BodyPublishers.ofString(body))
				.build();
			HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
			if (response.statusCode() != 200) {
				throw new RuntimeException("Failed to get Keycloak admin token: " + response.statusCode() + " " + response.body());
			}
			Map<?, ?> map = objectMapper.readValue(response.body(), Map.class);
			return (String) map.get("access_token");
		} catch (Exception e) {
			throw new RuntimeException("Erreur de connexion à Keycloak: " + e.getMessage(), e);
		}
	}

	public String createUser(String email, String password, String fullName) {
		try {
			String token = getAdminToken();
			Map<String, Object> credential = Map.of(
				"type", "password",
				"value", password,
				"temporary", false
			);
			String firstName = fullName;
			String lastName = "";
			if (fullName != null) {
				int idx = fullName.indexOf(' ');
				if (idx > 0) {
					firstName = fullName.substring(0, idx).trim();
					lastName = fullName.substring(idx + 1).trim();
				}
			}
			Map<String, Object> userBody = Map.of(
				"username", email,
				"email", email,
				"firstName", firstName,
				"lastName", lastName,
				"emailVerified", true,
				"enabled", true,
				"credentials", List.of(credential)
			);
			String json = objectMapper.writeValueAsString(userBody);
			HttpRequest request = HttpRequest.newBuilder()
				.uri(URI.create(keycloakUrl + "/admin/realms/" + realm + "/users"))
				.header("Content-Type", "application/json")
				.header("Authorization", "Bearer " + token)
				.POST(HttpRequest.BodyPublishers.ofString(json))
				.build();
			HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
			if (response.statusCode() != 201) {
				throw new RuntimeException("Échec de création utilisateur Keycloak: " + response.statusCode() + " " + response.body());
			}
			String location = response.headers().firstValue("Location").orElse(null);
			if (location == null) {
				throw new RuntimeException("Keycloak n'a pas retourné l'emplacement du nouvel utilisateur");
			}
			return location.substring(location.lastIndexOf('/') + 1);
		} catch (Exception e) {
			throw new RuntimeException("Erreur lors de la création utilisateur Keycloak: " + e.getMessage(), e);
		}
	}

	public void assignRole(String userId, String role) {
		try {
			String token = getAdminToken();
			String rolesJson = httpClient.send(
				HttpRequest.newBuilder()
					.uri(URI.create(keycloakUrl + "/admin/realms/" + realm + "/roles"))
					.header("Authorization", "Bearer " + token)
					.GET()
					.build(),
				HttpResponse.BodyHandlers.ofString()
			).body();
			List<Map<?, ?>> allRoles = objectMapper.readValue(rolesJson, List.class);
			String roleId = null;
			String roleName = null;
			for (Map<?, ?> r : allRoles) {
				if (role.equals(r.get("name"))) {
					roleId = (String) r.get("id");
					roleName = (String) r.get("name");
					break;
				}
			}
			if (roleId == null) {
				throw new RuntimeException("Rôle Keycloak introuvable: " + role);
			}
			List<Map<String, String>> roleMapping = List.of(Map.of("id", roleId, "name", roleName));
			String mappingJson = objectMapper.writeValueAsString(roleMapping);
			HttpRequest request = HttpRequest.newBuilder()
				.uri(URI.create(keycloakUrl + "/admin/realms/" + realm + "/users/" + userId + "/role-mappings/realm"))
				.header("Content-Type", "application/json")
				.header("Authorization", "Bearer " + token)
				.POST(HttpRequest.BodyPublishers.ofString(mappingJson))
				.build();
			HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
			if (response.statusCode() != 204) {
				throw new RuntimeException("Échec d'attribution du rôle Keycloak: " + response.statusCode() + " " + response.body());
			}
		} catch (Exception e) {
			throw new RuntimeException("Erreur lors de l'attribution du rôle Keycloak: " + e.getMessage(), e);
		}
	}

	public void enableResetPassword() {
		try {
			String token = getAdminToken();
			String realmJson = httpClient.send(
				HttpRequest.newBuilder()
					.uri(URI.create(keycloakUrl + "/admin/realms/" + realm))
					.header("Authorization", "Bearer " + token)
					.GET()
					.build(),
				HttpResponse.BodyHandlers.ofString()
			).body();
			@SuppressWarnings("unchecked")
			Map<String, Object> realmConfig = objectMapper.readValue(realmJson, Map.class);
			realmConfig.put("resetPasswordAllowed", true);
			String updatedJson = objectMapper.writeValueAsString(realmConfig);
			HttpRequest request = HttpRequest.newBuilder()
				.uri(URI.create(keycloakUrl + "/admin/realms/" + realm))
				.header("Content-Type", "application/json")
				.header("Authorization", "Bearer " + token)
				.PUT(HttpRequest.BodyPublishers.ofString(updatedJson))
				.build();
			HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
			if (response.statusCode() != 204) {
				throw new RuntimeException("Échec de configuration du realm: " + response.statusCode() + " " + response.body());
			}
		} catch (Exception e) {
			throw new RuntimeException("Erreur lors de la configuration du realm: " + e.getMessage(), e);
		}
	}

	public void deleteUser(String keycloakId) {
		try {
			String token = getAdminToken();
			HttpRequest request = HttpRequest.newBuilder()
				.uri(URI.create(keycloakUrl + "/admin/realms/" + realm + "/users/" + keycloakId))
				.header("Authorization", "Bearer " + token)
				.DELETE()
				.build();
			HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
			if (response.statusCode() != 204) {
				throw new RuntimeException("Échec de suppression utilisateur Keycloak: " + response.statusCode() + " " + response.body());
			}
		} catch (Exception e) {
			throw new RuntimeException("Erreur lors de la suppression utilisateur Keycloak: " + e.getMessage(), e);
		}
	}
}