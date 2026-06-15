package com.artlink.post.exceptions;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.UNPROCESSABLE_ENTITY)
public class ContentBlockedException extends RuntimeException {
    public ContentBlockedException(String message) {
        super(message);
    }
}
