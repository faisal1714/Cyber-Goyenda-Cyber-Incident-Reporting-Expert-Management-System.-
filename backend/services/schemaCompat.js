// True when a query failed only because a migration has not been applied yet.
// Lets new features degrade gracefully instead of breaking existing endpoints.
function isMissingSchema(err) {
  return !!err && (err.code === 'ER_BAD_FIELD_ERROR' || err.code === 'ER_NO_SUCH_TABLE');
}

module.exports = { isMissingSchema };
