const pool = require('../db/pool');

const SENSITIVE_KEYS = new Set([
  'password',
  'password_hash',
  'token',
  'jwt',
  'secret',
  'authorization',
]);

function sanitizeDetails(obj) {
  if (!obj || typeof obj !== 'object') return {};
  if (Array.isArray(obj)) return obj.map(sanitizeDetails);
  const clean = {};
  for (const [key, val] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      clean[key] = '[REDACTED]';
    } else if (val && typeof val === 'object') {
      clean[key] = sanitizeDetails(val);
    } else {
      clean[key] = val;
    }
  }
  return clean;
}

async function logAudit({
  actorId = null,
  action,
  entityType,
  entityId = null,
  details = {},
  ipAddress = null,
  client = null,
}) {
  const executor = client || pool;
  const safeDetails = sanitizeDetails(details);
  await executor.query(
    `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details, ip_address)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6)`,
    [actorId, action, entityType, entityId, JSON.stringify(safeDetails), ipAddress]
  );
}

async function createNotification({
  userId,
  title,
  message,
  type = 'info',
  entityType = null,
  entityId = null,
  client = null,
}) {
  const executor = client || pool;
  await executor.query(
    `INSERT INTO notifications (user_id, title, message, type, entity_type, entity_id)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [userId, title, message, type, entityType, entityId]
  );
}

module.exports = { logAudit, createNotification };
