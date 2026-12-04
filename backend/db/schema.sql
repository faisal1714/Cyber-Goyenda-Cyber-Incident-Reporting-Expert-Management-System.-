-- =========================================================
-- Cyber Goyenda - An Intelligent Cyber Incident Reporting
-- and Expert Management System
-- Database Schema (MySQL) - rebuilt for the Node/Express/JWT stack
-- =========================================================

CREATE DATABASE IF NOT EXISTS cyber_goyenda_app
  CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;

USE cyber_goyenda_app;

-- ---------------------------------------------------------
-- users : people who report cyber incidents
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NULL,       -- bcrypt hash; NULL for Google-only accounts
  google_id VARCHAR(255) NULL UNIQUE, -- Google "sub" claim, set for Google Sign-In accounts
  phone VARCHAR(20) NULL,           -- optional, used for SMS notifications
  role ENUM('user') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- admins : system administrators
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,   -- bcrypt hash
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------
-- experts : cybersecurity specialists available for assignment
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS experts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  specialization VARCHAR(100) DEFAULT NULL,
  email VARCHAR(100) DEFAULT NULL,
  password VARCHAR(255) NULL,            -- bcrypt hash; NULL = expert cannot log in yet
  available TINYINT(1) NOT NULL DEFAULT 1
);

-- ---------------------------------------------------------
-- incident_templates : predefined incident categories used
-- for automatic keyword-based matching
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS incident_templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type VARCHAR(50) NOT NULL,
  severity VARCHAR(20) NOT NULL,
  keywords TEXT NOT NULL,
  description TEXT NOT NULL
);

-- ---------------------------------------------------------
-- user_incidents : incidents reported by users
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_incidents (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  type VARCHAR(50),
  severity VARCHAR(20),
  description TEXT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  matched_template_id INT NULL,
  status ENUM('matched','expert_request') DEFAULT 'expert_request',
  expert_name VARCHAR(100) DEFAULT NULL,
  admin_status ENUM('pending','assigned','in_progress','completed') DEFAULT 'pending',
  expert_id INT NULL,
  confidence TINYINT UNSIGNED NOT NULL DEFAULT 0,
  resolved_at DATETIME NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (matched_template_id) REFERENCES incident_templates(id) ON DELETE SET NULL,
  FOREIGN KEY (expert_id) REFERENCES experts(id) ON DELETE SET NULL
);

-- ---------------------------------------------------------
-- expert_requests : requests for expert assistance
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS expert_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  incident_id INT NULL,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL,
  business_name VARCHAR(150) DEFAULT NULL,
  reason TEXT NOT NULL,
  status ENUM('pending','approved','rejected','assigned') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (incident_id) REFERENCES user_incidents(id) ON DELETE SET NULL
);


-- ---------------------------------------------------------
-- chat_messages : real-time chat history (one thread per incident)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS chat_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  incident_id INT NOT NULL,
  sender_type ENUM('user','expert','admin') NOT NULL,
  sender_id INT NOT NULL,
  sender_name VARCHAR(100) NOT NULL,
  message TEXT NOT NULL,
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_chat_incident (incident_id, id),
  FOREIGN KEY (incident_id) REFERENCES user_incidents(id) ON DELETE CASCADE
);

-- ---------------------------------------------------------
-- notifications : log of every email / SMS sent on status change
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  incident_id INT NULL,
  channel ENUM('email','sms') NOT NULL,
  delivery_status ENUM('sent','failed','skipped') NOT NULL,
  detail VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (incident_id) REFERENCES user_incidents(id) ON DELETE CASCADE
);

-- ---------------------------------------------------------
-- Seed data (templates, demo experts, Bangladesh scenarios, official
-- reporting channels) is NO LONGER inserted here. Plain INSERTs ran again on
-- every `npm run seed` and duplicated rows. It now lives in
-- db/migrations + db/seeds, which only insert rows that are missing.
-- Apply with:  npm run migrate   (existing DB)  or  npm run seed  (new DB)
-- ---------------------------------------------------------

-- NOTE: The default admin account and the expert login passwords are
-- created by `npm run seed` (backend/db/seed.js), not here, so passwords
-- are properly bcrypt-hashed instead of stored in plain SQL.
