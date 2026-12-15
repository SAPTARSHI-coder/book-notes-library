-- PostgreSQL schema for Capstone Project 5 — Book Notes Library (Section 34)
CREATE TABLE IF NOT EXISTS books (
    id         SERIAL PRIMARY KEY,
    title      VARCHAR(180) NOT NULL,
    author     VARCHAR(120) NOT NULL,
    isbn       VARCHAR(20)  NOT NULL,
    rating     SMALLINT     NOT NULL CHECK (rating BETWEEN 1 AND 5),
    date_read  DATE         NOT NULL,
    notes      TEXT         NOT NULL,
    created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
