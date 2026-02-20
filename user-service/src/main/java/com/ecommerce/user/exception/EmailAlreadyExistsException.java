package com.ecommerce.user.exception;

/**
 * Exception levée lorsqu'un email est déjà utilisé lors de l'inscription.
 */
public class EmailAlreadyExistsException extends RuntimeException {
    public EmailAlreadyExistsException(String message) {
        super(message);
    }
}
