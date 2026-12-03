const MAX_LENGTH = 1000;

// Returns the cleaned message text, or null if it is not acceptable.
function cleanMessage(raw) {
  if (typeof raw !== 'string') return null;
  const text = raw.trim();
  if (text.length === 0 || text.length > MAX_LENGTH) return null;
  return text;
}

function actorName(actor) {
  if (actor.type === 'admin') return `Admin (${actor.username})`;
  if (actor.type === 'expert') return actor.name;
  return actor.username;
}

module.exports = { cleanMessage, actorName, MAX_LENGTH };
