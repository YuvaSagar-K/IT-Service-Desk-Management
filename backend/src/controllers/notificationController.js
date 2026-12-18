const pool = require('../db/pool');
const asyncHandler = require('../utils/asyncHandler');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const listMyNotifications = asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT * FROM notifications
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 30`,
    [req.user.id]
  );

  const unreadRes = await pool.query(
    'SELECT COUNT(*)::int AS unread FROM notifications WHERE user_id = $1 AND is_read = FALSE',
    [req.user.id]
  );

  res.json({
    success: true,
    data: result.rows,
    unreadCount: unreadRes.rows[0].unread,
  });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  await pool.query(
    'UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2',
    [id, req.user.id]
  );
  res.json({ success: true });
});

const markAllRead = asyncHandler(async (req, res) => {
  await pool.query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE', [
    req.user.id,
  ]);
  res.json({ success: true });
});

const listAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, ['created_at'], 'created_at');
  const { action, entity_type } = req.query;

  const conditions = [];
  const params = [];

  if (action) {
    params.push(`%${action.trim()}%`);
    conditions.push(`al.action ILIKE $${params.length}`);
  }
  if (entity_type) {
    params.push(entity_type);
    conditions.push(`al.entity_type = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM audit_logs al ${whereClause}`, params);

  const dataParams = [...params, limit, offset];
  const result = await pool.query(
    `SELECT al.*, u.email AS actor_email, u.role AS actor_role, e.full_name AS actor_name
     FROM audit_logs al
     LEFT JOIN users u ON u.id = al.actor_id
     LEFT JOIN employees e ON e.user_id = u.id
     ${whereClause}
     ORDER BY al.created_at DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  res.json({
    success: true,
    data: result.rows,
    pagination: buildPaginationMeta(countRes.rows[0].total, page, limit),
  });
});

module.exports = {
  listMyNotifications,
  markNotificationRead,
  markAllRead,
  listAuditLogs,
};
