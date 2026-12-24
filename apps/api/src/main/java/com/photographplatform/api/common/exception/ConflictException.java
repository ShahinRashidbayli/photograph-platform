package com.photographplatform.api.common.exception;

public class ConflictException extends RuntimeException {

    private final String code;

    public ConflictException(String message) {
        this(ErrorCode.CONFLICT, message);
    }

    /**
     * For a conflict the client has to tell apart from the others — one it
     * answers with its own screen or its own translated sentence rather than
     * the server's English message.
     */
    public ConflictException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
