const express = require('express');
const PDFDocument = require('pdfkit');
const pool = require('../db/pool');
const authUser = require('../middleware/authUser');
const { matchTemplate } = require('../utils/templateMatcher');
const { notifyStatusChange } = require('../services/notificationService');
const { recordStatusChange } = require('../services/statusHistory');
const { getTemplateGuidance } = require('../services/guidance');

const router = express.Router();

// ---------------------------------------------------------
// POST /api/incidents  (submit a cyber incident)
// The template engine scores every template against the description
// (see utils/templateMatcher.js). A strong match gives instant
// guidance, otherwise the case is flagged for expert review.
// ---------------------------------------------------------
router.post('/', authUser, async (req, res) => {
  try {
    let { type, severity, description } = req.body;

    if (!description || !description.trim()) {
      return res.status(400).json({ status: 'error', message: 'Description is required' });
    }

    const [templates] = await pool.query('SELECT * FROM incident_templates');
    const result = matchTemplate(description, templates);

    let matchedId = null;
    let status = 'expert_request';
    let confidence = 0;

    if (result.strong) {
      matchedId = result.template.id;
      type = result.template.type;
      severity = result.template.severity;
      status = 'matched';
      confidence = result.confidence;
    }

    const [insert] = await pool.query(
      `INSERT INTO user_incidents (user_id, type, severity, description, matched_template_id, status, confidence)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, type || null, severity || null, description.toLowerCase(), matchedId, status, confidence]
    );

    const incidentId = insert.insertId;
    const incident = await fetchIncidentWithTemplate(incidentId);

    await recordStatusChange({
      incidentId,
      from: null,
      to: 'pending',
      actorType: 'user',
      actorId: req.user.id,
      note: status === 'matched' ? `Submitted - auto-matched as ${incident.type} (${confidence}%)` : 'Submitted - awaiting expert review',
    });
    incident.guidance = await getTemplateGuidance(incident.matched_template_id);

    // fire-and-forget: a failing mail/SMS gateway must not break submission
    notifyStatusChange(incidentId, 'submitted');

    res.status(201).json({ status: 'success', incident });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Database error' });
  }
});

// ---------------------------------------------------------
// GET /api/incidents/mine  (incident history of the logged-in user)
// ---------------------------------------------------------
router.get('/mine', authUser, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, type, severity, status, admin_status, expert_name, confidence, timestamp
       FROM user_incidents WHERE user_id = ? ORDER BY id DESC`,
      [req.user.id]
    );
    res.json({ status: 'success', incidents: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Database error' });
  }
});

// ---------------------------------------------------------
// GET /api/incidents/:id
// ---------------------------------------------------------
router.get('/:id', authUser, async (req, res) => {
  try {
    const incident = await fetchIncidentWithTemplate(req.params.id);
    if (!incident || incident.user_id !== req.user.id) {
      return res.status(404).json({ status: 'error', message: 'Incident not found' });
    }
    incident.guidance = await getTemplateGuidance(incident.matched_template_id);
    res.json({ status: 'success', incident });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Database error' });
  }
});

// ---------------------------------------------------------
// GET /api/incidents/:id/report  (download PDF report)
// ---------------------------------------------------------
router.get('/:id/report', authUser, async (req, res) => {
  try {
    const incident = await fetchIncidentWithTemplate(req.params.id);
    if (!incident || incident.user_id !== req.user.id) {
      return res.status(404).json({ status: 'error', message: 'Incident not found' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=incident_${incident.id}.pdf`
    );

    const doc = new PDFDocument({ margin: 50 });
    doc.pipe(res);

    doc.fontSize(20).text('Cyber Goyenda - Incident Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12);
    doc.text(`Incident ID: ${incident.id}`);
    doc.text(`Type: ${incident.type || 'Unknown'}`);
    doc.text(`Severity: ${incident.severity || 'Unknown'}`);
    doc.text(`Status: ${incident.status}`);
    doc.text(`Case progress: ${incident.admin_status}`);
    if (incident.status === 'matched') doc.text(`Match confidence: ${incident.confidence}%`);
    if (incident.expert_name) doc.text(`Assigned expert: ${incident.expert_name}`);
    doc.text(`Reported at: ${incident.timestamp}`);
    doc.moveDown();
    doc.text('Description:', { underline: true });
    doc.text(incident.description || '');
    doc.moveDown();

    if (incident.status === 'matched') {
      doc.text('Analysis:', { underline: true });
      doc.text(incident.template_desc || '');

      const guidance = await getTemplateGuidance(incident.matched_template_id);
      if (guidance && guidance.preliminary_guidance) {
        doc.moveDown();
        doc.text('Recommended first steps:', { underline: true });
        doc.text(guidance.preliminary_guidance);
      }
      if (guidance && guidance.channels.length) {
        doc.moveDown();
        doc.text('Where to report:', { underline: true });
        guidance.channels.forEach((c) => {
          const contact = [c.phone, c.email, c.website_url].filter(Boolean).join(' | ');
          doc.text(`- ${c.name}${contact ? ': ' + contact : ''}`);
        });
      }
    } else {
      doc.text('Recommendation:', { underline: true });
      doc.text('Expert assistance required.');
    }

    doc.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: 'Could not generate report' });
  }
});

async function fetchIncidentWithTemplate(id) {
  const [rows] = await pool.query(
    `SELECT ui.*, it.description AS template_desc
     FROM user_incidents ui
     LEFT JOIN incident_templates it ON ui.matched_template_id = it.id
     WHERE ui.id = ?`,
    [id]
  );
  return rows[0] || null;
}

module.exports = router;
