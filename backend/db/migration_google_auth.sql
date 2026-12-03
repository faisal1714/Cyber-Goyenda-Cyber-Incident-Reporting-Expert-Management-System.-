-- =========================================================
-- Migration: add Google Sign-In support to an EXISTING
-- cyber_goyenda_app database (no data is deleted).
-- Run this once in phpMyAdmin -> cyber_goyenda_app -> SQL tab.
-- =========================================================

ALTER TABLE users
  MODIFY password VARCHAR(255) NULL,
  ADD COLUMN google_id VARCHAR(255) NULL UNIQUE;
