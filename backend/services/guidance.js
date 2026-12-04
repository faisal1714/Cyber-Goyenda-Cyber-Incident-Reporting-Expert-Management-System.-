const pool = require('../db/pool');
const { isMissingSchema } = require('./schemaCompat');

/**
 * Preliminary guidance + official reporting channels for a matched template.
 * Returns null when the template has none or the migration has not run.
 */
async function getTemplateGuidance(templateId) {
  if (!templateId) return null;
  try {
    const [[tpl]] = await pool.query(
      `SELECT category, preliminary_guidance, evidence_checklist, recommended_specialization, requires_expert
       FROM incident_templates WHERE id = ?`,
      [templateId]
    );
    if (!tpl) return null;

    const [channels] = await pool.query(
      `SELECT rc.code, rc.name, rc.organization, rc.channel_type, rc.phone, rc.email, rc.website_url,
              rc.description, rc.available_hours, rc.is_emergency, rc.last_verified_at
       FROM template_reporting_channels trc
       JOIN reporting_channels rc ON rc.id = trc.channel_id
       WHERE trc.template_id = ? AND rc.is_active = 1
       ORDER BY trc.priority, rc.id`,
      [templateId]
    );

    if (!tpl.preliminary_guidance && !tpl.evidence_checklist && channels.length === 0) return null;
    return { ...tpl, requires_expert: !!tpl.requires_expert, channels };
  } catch (err) {
    if (isMissingSchema(err)) return null;
    throw err;
  }
}

module.exports = { getTemplateGuidance };
