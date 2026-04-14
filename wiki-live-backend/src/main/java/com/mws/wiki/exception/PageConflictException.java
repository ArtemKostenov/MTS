package com.mws.wiki.exception;

public class PageConflictException extends RuntimeException {

    public PageConflictException(String message) {
        super(message);
    }
}
