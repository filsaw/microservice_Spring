package com.ecommerce.order.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.JobParameters;
import org.springframework.batch.core.JobParametersBuilder;
import org.springframework.batch.core.launch.JobLauncher;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

/**
 * Contrôleur REST pour lancer le batch de rapport de chiffre d'affaires.
 *
 * Endpoint :
 *   POST /api/orders/report/revenue - Lancer le rapport de CA (ADMIN)
 */
@RestController
@RequestMapping("/api/orders/report")
@RequiredArgsConstructor
@Slf4j
public class RevenueReportController {

    private final JobLauncher jobLauncher;
    private final Job revenueReportJob;

    /**
     * Lancer manuellement le batch de rapport de chiffre d'affaires.
     */
    @PostMapping("/revenue")
    public ResponseEntity<Map<String, String>> generateRevenueReport() {
        try {
            JobParameters params = new JobParametersBuilder()
                    .addLong("timestamp", System.currentTimeMillis())
                    .toJobParameters();

            jobLauncher.run(revenueReportJob, params);

            Map<String, String> response = new HashMap<>();
            response.put("status", "SUCCESS");
            response.put("message", "Rapport de chiffre d'affaires généré avec succès. Consultez les logs.");

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Erreur lors de la génération du rapport : {}", e.getMessage());

            Map<String, String> response = new HashMap<>();
            response.put("status", "ERREUR");
            response.put("message", e.getMessage());

            return ResponseEntity.internalServerError().body(response);
        }
    }
}
