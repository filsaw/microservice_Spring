package com.ecommerce.order.batch;

import com.ecommerce.order.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.batch.core.Job;
import org.springframework.batch.core.Step;
import org.springframework.batch.core.job.builder.JobBuilder;
import org.springframework.batch.core.launch.support.RunIdIncrementer;
import org.springframework.batch.core.repository.JobRepository;
import org.springframework.batch.core.step.builder.StepBuilder;
import org.springframework.batch.core.step.tasklet.Tasklet;
import org.springframework.batch.repeat.RepeatStatus;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.transaction.PlatformTransactionManager;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;

/**
 * Configuration Spring Batch pour la génération de rapports de chiffre d'affaires.
 * Ce job peut être déclenché manuellement via un endpoint REST ou planifié.
 *
 * Rapport généré : CA quotidien, mensuel ou par période personnalisée.
 */
@Configuration
@RequiredArgsConstructor
@Slf4j
public class RevenueReportBatchConfig {

    private final OrderRepository orderRepository;

    /**
     * Job principal : Rapport de chiffre d'affaires.
     */
    @Bean
    public Job revenueReportJob(JobRepository jobRepository, Step revenueReportStep) {
        return new JobBuilder("revenueReportJob", jobRepository)
                .incrementer(new RunIdIncrementer())
                .start(revenueReportStep)
                .build();
    }

    /**
     * Étape unique : calcul et affichage du rapport de CA.
     */
    @Bean
    public Step revenueReportStep(JobRepository jobRepository,
                                   PlatformTransactionManager transactionManager) {
        return new StepBuilder("revenueReportStep", jobRepository)
                .tasklet(revenueReportTasklet(), transactionManager)
                .build();
    }

    /**
     * Tasklet qui calcule le chiffre d'affaires.
     * Génère un rapport pour la journée en cours et le mois en cours.
     */
    @Bean
    public Tasklet revenueReportTasklet() {
        return (contribution, chunkContext) -> {
            DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM/yyyy");

            // ====== Rapport journalier ======
            LocalDateTime debutJour = LocalDate.now().atStartOfDay();
            LocalDateTime finJour = LocalDate.now().atTime(LocalTime.MAX);

            BigDecimal caJournalier = orderRepository.calculateRevenueBetween(debutJour, finJour);
            Long commandesJour = orderRepository.countOrdersBetween(debutJour, finJour);

            // ====== Rapport mensuel ======
            LocalDateTime debutMois = LocalDate.now().withDayOfMonth(1).atStartOfDay();
            LocalDateTime finMois = LocalDate.now().atTime(LocalTime.MAX);

            BigDecimal caMensuel = orderRepository.calculateRevenueBetween(debutMois, finMois);
            Long commandesMois = orderRepository.countOrdersBetween(debutMois, finMois);

            // ====== Affichage du rapport ======
            log.info("╔══════════════════════════════════════════════════╗");
            log.info("║         RAPPORT DE CHIFFRE D'AFFAIRES           ║");
            log.info("╠══════════════════════════════════════════════════╣");
            log.info("║ Date du rapport : {}                   ║",
                    LocalDate.now().format(formatter));
            log.info("╠══════════════════════════════════════════════════╣");
            log.info("║ 📅 JOURNALIER                                   ║");
            log.info("║   Commandes : {}                                ║",
                    String.format("%-5d", commandesJour));
            log.info("║   CA        : {} €                          ║",
                    String.format("%-10.2f", caJournalier));
            log.info("╠══════════════════════════════════════════════════╣");
            log.info("║ 📆 MENSUEL (depuis le 01/{})              ║",
                    LocalDate.now().format(DateTimeFormatter.ofPattern("MM/yyyy")));
            log.info("║   Commandes : {}                                ║",
                    String.format("%-5d", commandesMois));
            log.info("║   CA        : {} €                          ║",
                    String.format("%-10.2f", caMensuel));
            log.info("╚══════════════════════════════════════════════════╝");

            return RepeatStatus.FINISHED;
        };
    }
}
