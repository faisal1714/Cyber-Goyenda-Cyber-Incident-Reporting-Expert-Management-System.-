-- =========================================================
-- Migration v2: upgrade an EXISTING cyber_goyenda_app database
-- to Cyber Goyenda 2.0 (chat, notifications, expert login,
-- confidence score). No data is deleted. Run ONCE.
--   mysql -u root -p cyber_goyenda_app < backend/db/migration_v2.sql
-- Fresh installs do not need this file - schema.sql already
-- contains everything.
-- =========================================================

USE cyber_goyenda_app;

ALTER TABLE users
  ADD COLUMN phone VARCHAR(20) NULL;

ALTER TABLE experts
  ADD COLUMN password VARCHAR(255) NULL,
  ADD COLUMN available TINYINT(1) NOT NULL DEFAULT 1;

ALTER TABLE user_incidents
  MODIFY admin_status ENUM('pending','assigned','in_progress','completed') DEFAULT 'pending',
  ADD COLUMN expert_id INT NULL,
  ADD COLUMN confidence TINYINT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN resolved_at DATETIME NULL,
  ADD CONSTRAINT fk_incident_expert FOREIGN KEY (expert_id) REFERENCES experts(id) ON DELETE SET NULL;

-- Link already-assigned incidents to experts by name
UPDATE user_incidents ui
  JOIN experts e ON e.name = ui.expert_name
  SET ui.expert_id = e.id
  WHERE ui.expert_name IS NOT NULL;

UPDATE user_incidents SET resolved_at = timestamp WHERE admin_status = 'completed' AND resolved_at IS NULL;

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

INSERT INTO incident_templates (type, severity, keywords, description) VALUES
('Online Fraud', 'High', 'online scam,fake shop,payment fraud,money lost,fake seller', 'Online purchase or payment fraud reported'),
('Identity Theft', 'Critical', 'identity theft,stolen identity,fake account in my name,nid misused', 'Personal identity information is being misused'),
('Cyber Harassment', 'Medium', 'harassment,cyberbullying,threatening messages,blackmail,abusive messages', 'Cyber harassment or threatening behaviour detected'),
('Social Media Hacking', 'High', 'facebook hacked,instagram hacked,account hijacked,cannot login social', 'Social media account takeover detected'),
('Mobile Banking Fraud', 'Critical', 'bkash,nagad,mobile banking,pin shared,unauthorized transaction', 'Mobile banking / wallet fraud detected'),
('Data Breach', 'Critical', 'data leak,data breach,leaked database,personal data exposed', 'Sensitive data exposure or breach detected'),
('Spyware', 'High', 'spyware,stalkerware,phone is being monitored,keylogger', 'Spyware or monitoring software detected');
