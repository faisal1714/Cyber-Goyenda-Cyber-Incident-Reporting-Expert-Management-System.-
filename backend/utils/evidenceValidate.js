const EVIDENCE_TYPES = ['screenshot', 'email', 'sms', 'call_log', 'transaction_receipt', 'url', 'document', 'audio', 'video', 'other'];
const SHA256_RE = /^[a-f0-9]{64}$/;
const MAX_SIZE_BYTES = 500 * 1024 * 1024; // metadata only - this is just a sanity ceiling
const MAX_ITEMS_PER_INCIDENT = 50;

function str(v, max) {
  if (v === undefined || v === null || v === '') return null;
  if (typeof v !== 'string') return undefined; // invalid
  const t = v.trim();
  if (t.length > max) return undefined;
  return t || null;
}

/**
 * Validates evidence metadata sent by the client.
 * @returns {{ok:true, value:object} | {ok:false, error:string}}
 */
function validateEvidence(body) {
  const b = body || {};
  const evidenceType = b.evidence_type || 'other';
  if (!EVIDENCE_TYPES.includes(evidenceType)) return { ok: false, error: 'Invalid evidence_type' };

  const filename = str(b.original_filename, 255);
  const mime = str(b.mime_type, 100);
  const description = str(b.description, 1000);
  const reference = str(b.external_reference, 500);
  if ([filename, mime, description, reference].includes(undefined)) {
    return { ok: false, error: 'A text field is invalid or too long' };
  }

  let sha = null;
  if (b.sha256 !== undefined && b.sha256 !== null && b.sha256 !== '') {
    sha = String(b.sha256).trim().toLowerCase();
    if (!SHA256_RE.test(sha)) return { ok: false, error: 'sha256 must be 64 hex characters' };
  }

  let size = null;
  if (b.size_bytes !== undefined && b.size_bytes !== null && b.size_bytes !== '') {
    size = Number(b.size_bytes);
    if (!Number.isInteger(size) || size < 0 || size > MAX_SIZE_BYTES) return { ok: false, error: 'Invalid size_bytes' };
  }

  let capturedAt = null;
  if (b.captured_at) {
    const d = new Date(b.captured_at);
    if (Number.isNaN(d.getTime()) || d.getTime() > Date.now() + 24 * 3600 * 1000) {
      return { ok: false, error: 'Invalid captured_at' };
    }
    capturedAt = d.toISOString().slice(0, 19).replace('T', ' ');
  }

  if (!filename && !reference && !description) {
    return { ok: false, error: 'Provide a filename, a reference/link, or a description' };
  }

  return {
    ok: true,
    value: {
      evidence_type: evidenceType,
      original_filename: filename,
      mime_type: mime,
      size_bytes: size,
      sha256: sha,
      external_reference: reference,
      description,
      captured_at: capturedAt,
    },
  };
}

module.exports = { validateEvidence, EVIDENCE_TYPES, MAX_ITEMS_PER_INCIDENT };
