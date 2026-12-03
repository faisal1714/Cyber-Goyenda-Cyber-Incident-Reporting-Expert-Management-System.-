/**
 * Template matching engine with a confidence score.
 *
 * Every incident_templates row has comma separated keywords. For a given
 * description we score each template:
 *   - first matched keyword          -> 50 points
 *   - every additional matched keyword -> +25 points
 *   - a matched multi-word keyword (e.g. "fake login") -> +10 points each
 *   - capped at 100
 * The template with the highest score wins. A score >= STRONG_MATCH_THRESHOLD
 * is a "strong match"; otherwise the incident is flagged for expert review.
 * (Any single keyword hit is a strong match, so behaviour stays compatible
 * with version 1 while the best template is now chosen, not just the first.)
 */
const STRONG_MATCH_THRESHOLD = 50;

function parseKeywords(raw) {
  return (raw || '')
    .toLowerCase()
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
}

function scoreTemplate(descriptionLower, template) {
  const keywords = parseKeywords(template.keywords);
  const matched = keywords.filter((k) => descriptionLower.includes(k));
  if (matched.length === 0) return { score: 0, matched };

  let score = 50 + (matched.length - 1) * 25;
  score += matched.filter((k) => k.includes(' ')).length * 10;
  return { score: Math.min(100, score), matched };
}

/**
 * @param {string} description
 * @param {Array<{id:number,type:string,severity:string,keywords:string}>} templates
 * @returns {{template: object|null, confidence: number, matchedKeywords: string[], strong: boolean}}
 */
function matchTemplate(description, templates) {
  const descriptionLower = String(description || '').toLowerCase();
  let best = { template: null, confidence: 0, matchedKeywords: [] };

  for (const tpl of templates || []) {
    const { score, matched } = scoreTemplate(descriptionLower, tpl);
    if (score > best.confidence) {
      best = { template: tpl, confidence: score, matchedKeywords: matched };
    }
  }

  return { ...best, strong: best.confidence >= STRONG_MATCH_THRESHOLD };
}

module.exports = { matchTemplate, scoreTemplate, parseKeywords, STRONG_MATCH_THRESHOLD };
