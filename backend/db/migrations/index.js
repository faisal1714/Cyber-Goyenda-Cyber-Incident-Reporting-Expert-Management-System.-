/**
 * Ordered, idempotent migrations for an EXISTING cyber_goyenda_app database.
 *
 * Rules every migration follows:
 *   - never DROP / TRUNCATE / DELETE, never rewrite existing user data
 *   - safe to re-run (checks information_schema / existing rows first)
 *   - new columns are nullable or have defaults, so old code keeps working
 *   - MySQL 5.7+/8 and MariaDB (XAMPP) compatible
 */
const h = require('../migrationHelpers');
const channels = require('../seeds/channels');
const tpl = require('../seeds/templates');

const TEMPLATE_COLS = [
  'type', 'severity', 'keywords', 'description',
  'category', 'preliminary_guidance', 'evidence_checklist', 'recommended_specialization', 'requires_expert',
];

module.exports = [
  /* ------------------------------------------------------------------
   * 000 - bring a v1 database (or one missing v2 / Google columns) up to
   * the structure the current backend code already expects. Equivalent to
   * migration_v2.sql + migration_google_auth.sql but safe to re-run.
   * ---------------------------------------------------------------- */
  {
    name: '000_baseline_compat',
    async up(conn, log) {
      await h.addColumnIfMissing(conn, 'users', 'phone', 'VARCHAR(20) NULL');
      await h.addColumnIfMissing(conn, 'users', 'google_id', 'VARCHAR(255) NULL UNIQUE');
      await conn.query('ALTER TABLE users MODIFY password VARCHAR(255) NULL');

      await h.addColumnIfMissing(conn, 'experts', 'password', 'VARCHAR(255) NULL');
      await h.addColumnIfMissing(conn, 'experts', 'available', 'TINYINT(1) NOT NULL DEFAULT 1');

      await conn.query(
        "ALTER TABLE user_incidents MODIFY admin_status ENUM('pending','assigned','in_progress','completed') DEFAULT 'pending'"
      );
      await h.addColumnIfMissing(conn, 'user_incidents', 'expert_id', 'INT NULL');
      await h.addColumnIfMissing(conn, 'user_incidents', 'confidence', 'TINYINT UNSIGNED NOT NULL DEFAULT 0');
      await h.addColumnIfMissing(conn, 'user_incidents', 'resolved_at', 'DATETIME NULL');
      await h.addForeignKeyIfMissing(conn, 'user_incidents', 'fk_incident_expert', '`expert_id`', 'experts', 'id', 'SET NULL');

      // link legacy assignments (stored only by name) to expert ids; only touches unlinked rows
      await conn.query(
        `UPDATE user_incidents ui JOIN experts e ON e.name = ui.expert_name
         SET ui.expert_id = e.id
         WHERE ui.expert_name IS NOT NULL AND ui.expert_id IS NULL`
      );
      await conn.query(
        `UPDATE user_incidents SET resolved_at = timestamp
         WHERE admin_status = 'completed' AND resolved_at IS NULL`
      );

      await conn.query(`CREATE TABLE IF NOT EXISTS chat_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        incident_id INT NOT NULL,
        sender_type ENUM('user','expert','admin') NOT NULL,
        sender_id INT NOT NULL,
        sender_name VARCHAR(100) NOT NULL,
        message TEXT NOT NULL,
        sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_chat_incident (incident_id, id),
        FOREIGN KEY (incident_id) REFERENCES user_incidents(id) ON DELETE CASCADE
      )`);
      await conn.query(`CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NULL,
        incident_id INT NULL,
        channel ENUM('email','sms') NOT NULL,
        delivery_status ENUM('sent','failed','skipped') NOT NULL,
        detail VARCHAR(255) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
        FOREIGN KEY (incident_id) REFERENCES user_incidents(id) ON DELETE CASCADE
      )`);
      log('v1/v2 structure verified');
    },
  },

  /* ------------------------------------------------------------------
   * 001 - original seed rows, ONLY into empty tables. This is what stops
   * `npm run seed` from duplicating templates/experts on every run, and it
   * never resurrects rows an admin deleted from a populated table.
   * ---------------------------------------------------------------- */
  {
    name: '001_seed_baseline',
    async up(conn, log) {
      if ((await h.countRows(conn, 'incident_templates')) === 0) {
        for (const t of tpl.baseline) {
          await conn.query(
            'INSERT INTO incident_templates (type, severity, keywords, description) VALUES (?, ?, ?, ?)',
            [t.type, t.severity, t.keywords, t.description]
          );
        }
        log(`seeded ${tpl.baseline.length} baseline templates`);
      } else {
        log('templates table not empty - baseline seed skipped');
      }
      if ((await h.countRows(conn, 'experts')) === 0) {
        for (const e of tpl.baselineExperts) {
          await conn.query('INSERT INTO experts (name, specialization, email) VALUES (?, ?, ?)', [e.name, e.specialization, e.email]);
        }
        log(`seeded ${tpl.baselineExperts.length} demo experts`);
      } else {
        log('experts table not empty - demo expert seed skipped');
      }
    },
  },

  /* ------------------------------------------------------------------
   * 002 - guidance fields on templates (all nullable / defaulted)
   * ---------------------------------------------------------------- */
  {
    name: '002_template_guidance_columns',
    async up(conn) {
      await h.addColumnIfMissing(conn, 'incident_templates', 'category', 'VARCHAR(40) NULL');
      await h.addColumnIfMissing(conn, 'incident_templates', 'preliminary_guidance', 'TEXT NULL');
      await h.addColumnIfMissing(conn, 'incident_templates', 'evidence_checklist', 'TEXT NULL');
      await h.addColumnIfMissing(conn, 'incident_templates', 'recommended_specialization', 'VARCHAR(100) NULL');
      await h.addColumnIfMissing(conn, 'incident_templates', 'requires_expert', 'TINYINT(1) NOT NULL DEFAULT 0');
    },
  },

  /* ------------------------------------------------------------------
   * 003 - official reporting channels (+ template mapping)
   * ---------------------------------------------------------------- */
  {
    name: '003_reporting_channels',
    async up(conn) {
      await conn.query(`CREATE TABLE IF NOT EXISTS reporting_channels (
        id INT AUTO_INCREMENT PRIMARY KEY,
        code VARCHAR(60) NOT NULL UNIQUE,
        name VARCHAR(150) NOT NULL,
        organization VARCHAR(150) NULL,
        channel_type ENUM('emergency','police','cert','regulator','financial','platform','legal_aid','other') NOT NULL DEFAULT 'other',
        phone VARCHAR(30) NULL,
        email VARCHAR(120) NULL,
        website_url VARCHAR(300) NULL,
        description TEXT NULL,
        available_hours VARCHAR(100) NULL,
        is_emergency TINYINT(1) NOT NULL DEFAULT 0,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        source_url VARCHAR(300) NULL,
        last_verified_at DATE NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )`);
      await conn.query(`CREATE TABLE IF NOT EXISTS template_reporting_channels (
        template_id INT NOT NULL,
        channel_id INT NOT NULL,
        priority TINYINT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (template_id, channel_id),
        FOREIGN KEY (template_id) REFERENCES incident_templates(id) ON DELETE CASCADE,
        FOREIGN KEY (channel_id) REFERENCES reporting_channels(id) ON DELETE CASCADE
      )`);
    },
  },
  {
    name: '004_seed_reporting_channels',
    async up(conn, log) {
      let added = 0;
      for (const c of channels) {
        const [exists] = await conn.query('SELECT id FROM reporting_channels WHERE code = ?', [c.code]);
        if (exists.length) continue; // never overwrite an admin-edited channel
        await conn.query(
          `INSERT INTO reporting_channels
             (code, name, organization, channel_type, phone, email, website_url, description,
              available_hours, is_emergency, source_url, last_verified_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
          [c.code, c.name, c.organization, c.channel_type, c.phone, c.email, c.website_url,
           c.description, c.available_hours, c.is_emergency, c.source_url, c.last_verified_at]
        );
        added++;
      }
      log(`${added} reporting channel(s) added`);
    },
  },

  /* ------------------------------------------------------------------
   * 005 - evidence METADATA (hash + descriptors; files are not stored yet)
   * ---------------------------------------------------------------- */
  {
    name: '005_incident_evidence',
    async up(conn) {
      await conn.query(`CREATE TABLE IF NOT EXISTS incident_evidence (
        id INT AUTO_INCREMENT PRIMARY KEY,
        incident_id INT NOT NULL,
        submitted_by_user_id INT NULL,
        evidence_type ENUM('screenshot','email','sms','call_log','transaction_receipt','url','document','audio','video','other') NOT NULL DEFAULT 'other',
        original_filename VARCHAR(255) NULL,
        mime_type VARCHAR(100) NULL,
        size_bytes BIGINT UNSIGNED NULL,
        sha256 CHAR(64) NULL,
        external_reference VARCHAR(500) NULL,
        description VARCHAR(1000) NULL,
        captured_at DATETIME NULL,
        storage_status ENUM('metadata_only','stored') NOT NULL DEFAULT 'metadata_only',
        storage_path VARCHAR(500) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_evidence_incident (incident_id),
        INDEX idx_evidence_sha (sha256),
        FOREIGN KEY (incident_id) REFERENCES user_incidents(id) ON DELETE CASCADE,
        FOREIGN KEY (submitted_by_user_id) REFERENCES users(id) ON DELETE SET NULL
      )`);
    },
  },

  /* ------------------------------------------------------------------
   * 006 - status history (audit trail). user_incidents.admin_status keeps
   * working as the "current" value; history is append-only.
   * ---------------------------------------------------------------- */
  {
    name: '006_incident_status_history',
    async up(conn, log) {
      await conn.query(`CREATE TABLE IF NOT EXISTS incident_status_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        incident_id INT NOT NULL,
        from_status VARCHAR(20) NULL,
        to_status VARCHAR(20) NOT NULL,
        changed_by_type ENUM('user','expert','admin','system') NOT NULL DEFAULT 'system',
        changed_by_id INT NULL,
        note VARCHAR(500) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_history_incident (incident_id, id),
        FOREIGN KEY (incident_id) REFERENCES user_incidents(id) ON DELETE CASCADE
      )`);

      // Backfill only incidents that have no history yet, using timestamps that already exist.
      const [r1] = await conn.query(
        `INSERT INTO incident_status_history (incident_id, from_status, to_status, changed_by_type, note, created_at)
         SELECT ui.id, NULL, 'pending', 'system', 'Backfilled: incident submitted', ui.timestamp
         FROM user_incidents ui
         WHERE NOT EXISTS (SELECT 1 FROM incident_status_history h WHERE h.incident_id = ui.id)`
      );
      const [r2] = await conn.query(
        `INSERT INTO incident_status_history (incident_id, from_status, to_status, changed_by_type, note, created_at)
         SELECT ui.id, 'pending', ui.admin_status, 'system', 'Backfilled: status at migration time',
                COALESCE(ui.resolved_at, ui.timestamp)
         FROM user_incidents ui
         WHERE ui.admin_status IN ('assigned','in_progress','completed')
           AND (SELECT COUNT(*) FROM incident_status_history h WHERE h.incident_id = ui.id) = 1`
      );
      log(`history backfilled for ${r1.affectedRows} incident(s), ${r2.affectedRows} with a later status`);
    },
  },

  /* ------------------------------------------------------------------
   * 007 - expert verification. Default 'verified' keeps every existing
   * expert working; new experts can be created as 'pending'.
   * ---------------------------------------------------------------- */
  {
    name: '007_expert_verification',
    async up(conn, log) {
      const added = await h.addColumnIfMissing(
        conn, 'experts', 'verification_status',
        "ENUM('pending','verified','suspended','rejected') NOT NULL DEFAULT 'verified'"
      );
      await h.addColumnIfMissing(conn, 'experts', 'credentials', 'TEXT NULL');
      await h.addColumnIfMissing(conn, 'experts', 'organization', 'VARCHAR(150) NULL');
      await h.addColumnIfMissing(conn, 'experts', 'phone', 'VARCHAR(20) NULL');
      await h.addColumnIfMissing(conn, 'experts', 'verified_at', 'DATETIME NULL');
      await h.addColumnIfMissing(conn, 'experts', 'verified_by', 'INT NULL');
      await h.addColumnIfMissing(conn, 'experts', 'verification_notes', 'VARCHAR(500) NULL');
      await h.addForeignKeyIfMissing(conn, 'experts', 'fk_expert_verified_by', '`verified_by`', 'admins', 'id', 'SET NULL');
      if (added) {
        // honest label: these were never vetted through the new workflow
        await conn.query(
          "UPDATE experts SET verification_notes = 'Existing expert - grandfathered before verification workflow' WHERE verification_notes IS NULL"
        );
        log('existing experts grandfathered as verified (verified_at left empty)');
      }
    },
  },

  /* ------------------------------------------------------------------
   * 008 - consultation workflow on expert_requests
   * ---------------------------------------------------------------- */
  {
    name: '008_consultation_workflow',
    async up(conn) {
      await conn.query(
        "ALTER TABLE expert_requests MODIFY status ENUM('pending','approved','rejected','assigned','completed') DEFAULT 'pending'"
      );
      await h.addColumnIfMissing(conn, 'expert_requests', 'expert_id', 'INT NULL');
      await h.addColumnIfMissing(conn, 'expert_requests', 'urgency', "ENUM('low','normal','high','critical') NOT NULL DEFAULT 'normal'");
      await h.addColumnIfMissing(conn, 'expert_requests', 'phone', 'VARCHAR(20) NULL');
      await h.addColumnIfMissing(conn, 'expert_requests', 'preferred_contact', "ENUM('chat','phone','email','video') NOT NULL DEFAULT 'chat'");
      await h.addColumnIfMissing(conn, 'expert_requests', 'admin_note', 'VARCHAR(500) NULL');
      await h.addColumnIfMissing(conn, 'expert_requests', 'updated_at', 'TIMESTAMP NULL DEFAULT NULL');
      await h.addForeignKeyIfMissing(conn, 'expert_requests', 'fk_request_expert', '`expert_id`', 'experts', 'id', 'SET NULL');

      // link requests that were already assigned (the old flow only changed the incident)
      await conn.query(
        `UPDATE expert_requests er JOIN user_incidents ui ON ui.id = er.incident_id
         SET er.expert_id = ui.expert_id
         WHERE er.status = 'assigned' AND er.expert_id IS NULL AND ui.expert_id IS NOT NULL`
      );
    },
  },

  /* ------------------------------------------------------------------
   * 009 - guidance for existing templates + Bangladesh scenarios +
   * template -> channel mapping
   * ---------------------------------------------------------------- */
  {
    name: '009_seed_bangladesh_templates',
    async up(conn, log) {
      let filled = 0;
      for (const [type, g] of Object.entries(tpl.guidance)) {
        // only fills templates that have no guidance yet; keywords/severity/description untouched
        const [r] = await conn.query(
          `UPDATE incident_templates
           SET category = ?, preliminary_guidance = ?, evidence_checklist = ?,
               recommended_specialization = ?, requires_expert = ?
           WHERE type = ? AND preliminary_guidance IS NULL`,
          [g.category, g.preliminary_guidance, g.evidence_checklist, g.recommended_specialization, g.requires_expert, type]
        );
        filled += r.affectedRows;
      }

      let inserted = 0;
      for (const t of tpl.newTemplates) {
        const [exists] = await conn.query('SELECT id FROM incident_templates WHERE type = ? LIMIT 1', [t.type]);
        if (exists.length) continue;
        await conn.query(
          `INSERT INTO incident_templates (${TEMPLATE_COLS.join(', ')}) VALUES (${TEMPLATE_COLS.map(() => '?').join(', ')})`,
          TEMPLATE_COLS.map((c) => t[c])
        );
        inserted++;
      }

      let mapped = 0;
      for (const [type, codes] of Object.entries(tpl.channelMap)) {
        const [tRows] = await conn.query('SELECT id FROM incident_templates WHERE type = ?', [type]);
        for (const trow of tRows) {
          for (let i = 0; i < codes.length; i++) {
            const [r] = await conn.query(
              `INSERT IGNORE INTO template_reporting_channels (template_id, channel_id, priority)
               SELECT ?, id, ? FROM reporting_channels WHERE code = ?`,
              [trow.id, i + 1, codes[i]]
            );
            mapped += r.affectedRows;
          }
        }
      }
      log(`guidance added to ${filled} template(s), ${inserted} new template(s), ${mapped} channel link(s)`);
    },
  },

  /* ------------------------------------------------------------------
   * 010 - indexes for the lookups the app already does
   * ---------------------------------------------------------------- */
  {
    name: '010_indexes',
    async up(conn) {
      await h.addIndexIfMissing(conn, 'user_incidents', 'idx_incident_admin_status', '`admin_status`');
      await h.addIndexIfMissing(conn, 'incident_templates', 'idx_template_type', '`type`');
    },
  },
];
