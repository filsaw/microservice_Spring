package com.ecommerce.user.aspect;

import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.*;
import org.springframework.stereotype.Component;

import java.util.Arrays;

/**
 * Aspect AOP pour le logging transversal.
 * Intercepte tous les appels aux contrôleurs et services
 * pour logger automatiquement les entrées, sorties et erreurs.
 */
@Aspect
@Component
@Slf4j
public class LoggingAspect {

    /**
     * Pointcut pour tous les contrôleurs REST.
     */
    @Pointcut("within(com.ecommerce..controller..*)")
    public void controllerPointcut() {}

    /**
     * Pointcut pour tous les services métier.
     */
    @Pointcut("within(com.ecommerce..service..*)")
    public void servicePointcut() {}

    /**
     * Log avant l'exécution d'une méthode de contrôleur.
     */
    @Before("controllerPointcut()")
    public void logBeforeController(JoinPoint joinPoint) {
        log.info("▶ REST [{}] - Méthode: {}() - Args: {}",
                joinPoint.getTarget().getClass().getSimpleName(),
                joinPoint.getSignature().getName(),
                Arrays.toString(joinPoint.getArgs()));
    }

    /**
     * Log après le retour d'une méthode de contrôleur.
     */
    @AfterReturning(pointcut = "controllerPointcut()", returning = "result")
    public void logAfterController(JoinPoint joinPoint, Object result) {
        log.info("◀ REST [{}] - Méthode: {}() - Résultat: {}",
                joinPoint.getTarget().getClass().getSimpleName(),
                joinPoint.getSignature().getName(),
                result != null ? result.getClass().getSimpleName() : "void");
    }

    /**
     * Log autour de l'exécution des méthodes de service (avec durée).
     */
    @Around("servicePointcut()")
    public Object logAroundService(ProceedingJoinPoint joinPoint) throws Throwable {
        long startTime = System.currentTimeMillis();
        String className = joinPoint.getTarget().getClass().getSimpleName();
        String methodName = joinPoint.getSignature().getName();

        log.debug("⏳ SERVICE [{}].{}() - Début d'exécution", className, methodName);

        try {
            Object result = joinPoint.proceed();
            long duration = System.currentTimeMillis() - startTime;

            log.debug("✅ SERVICE [{}].{}() - Terminé en {} ms",
                    className, methodName, duration);

            return result;
        } catch (Exception e) {
            long duration = System.currentTimeMillis() - startTime;

            log.error("❌ SERVICE [{}].{}() - Erreur après {} ms : {}",
                    className, methodName, duration, e.getMessage());

            throw e;
        }
    }

    /**
     * Log en cas d'exception dans les contrôleurs.
     */
    @AfterThrowing(pointcut = "controllerPointcut()", throwing = "exception")
    public void logException(JoinPoint joinPoint, Throwable exception) {
        log.error("🔥 EXCEPTION [{}].{}() : {} - {}",
                joinPoint.getTarget().getClass().getSimpleName(),
                joinPoint.getSignature().getName(),
                exception.getClass().getSimpleName(),
                exception.getMessage());
    }
}
