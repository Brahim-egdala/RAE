package com.project.demo.services;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import jakarta.annotation.PostConstruct;

@Service
public class FileStorageService {

    private static final Set<String> ALLOWED_TYPES = Set.of(
        "image/jpeg", "image/png", "image/gif", "image/svg+xml", "image/webp"
    );

    @Value("${app.upload.dir}")
    private String uploadDir;

    private Path uploadPath;

    @PostConstruct
    public void init() {
        uploadPath = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(uploadPath);
        } catch (IOException e) {
            throw new RuntimeException("Impossible de créer le répertoire de téléchargement : " + uploadPath, e);
        }
    }

    public String storeLogo(MultipartFile file, Long appId) {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("Le fichier est vide");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_TYPES.contains(contentType)) {
            throw new IllegalArgumentException("Type de fichier non autorisé : " + contentType
                + ". Types acceptés : JPEG, PNG, GIF, SVG, WEBP");
        }
        String originalFilename = file.getOriginalFilename();
        String extension = "";
        if (originalFilename != null && originalFilename.contains(".")) {
            extension = originalFilename.substring(originalFilename.lastIndexOf("."));
        }
        if (extension.isBlank()) {
            extension = ".png";
        }
        String filename = appId + "_" + UUID.randomUUID().toString() + extension;
        Path targetPath = uploadPath.resolve(filename);
        try {
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new RuntimeException("Impossible de sauvegarder le fichier : " + filename, e);
        }
        return "/uploads/logos/" + filename;
    }

    public void deleteLogo(String logoUrl) {
        if (logoUrl == null || logoUrl.isBlank()) {
            return;
        }
        String filename = logoUrl.substring(logoUrl.lastIndexOf("/") + 1);
        if (filename.contains("..") || filename.contains("/")) {
            return;
        }
        Path filePath = uploadPath.resolve(filename);
        try {
            Files.deleteIfExists(filePath);
        } catch (IOException e) {
            // log but don't throw — deletion is best-effort
        }
    }
}
