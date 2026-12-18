const pool = require('../db/pool');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { logAudit, createNotification } = require('../utils/auditLogger');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const SORT_FIELDS = {
  created_at: 't.created_at',
  updated_at: 't.updated_at',
  priority: 't.priority',
  status: 't.status',
  ticket_number: 't.ticket_number',
};

function canAccessTicket(user, ticket) {
  if (user.role === 'admin') return true;
  if (user.role === 'employee') return ticket.requester_id === user.id;
  if (user.role === 'it_support') {
    return ticket.assigned_to === user.id || ticket.assigned_to === null || ticket.requester_id === user.id;
  }
  return false;
}

const listTickets = asyncHandler(async (req, res) => {
  const { page, limit, offset, sortBy, sortOrder } = parsePagination(
    req.query,
    Object.keys(SORT_FIELDS),
    'created_at'
  );
  const { search, status, priority, category, scope } = req.query;

  const conditions = [];
  const params = [];

  if (req.user.role === 'employee') {
    params.push(req.user.id);
    conditions.push(`t.requester_id = $${params.length}`);
  } else if (req.user.role === 'it_support') {
    if (scope === 'assigned') {
      params.push(req.user.id);
      conditions.push(`t.assigned_to = $${params.length}`);
    } else if (scope === 'available') {
      conditions.push(`t.assigned_to IS NULL AND t.status = 'Open'`);
    } else {
      params.push(req.user.id);
      conditions.push(`(t.assigned_to = $${params.length} OR (t.assigned_to IS NULL AND t.status = 'Open'))`);
    }
  }

  if (search) {
    params.push(`%${search.trim()}%`);
    conditions.push(`(t.ticket_number ILIKE $${params.length} OR t.title ILIKE $${params.length} OR t.description ILIKE $${params.length})`);
  }
  if (status) {
    params.push(status);
    conditions.push(`t.status = $${params.length}`);
  }
  if (priority) {
    params.push(priority);
    conditions.push(`t.priority = $${params.length}`);
  }
  if (category) {
    params.push(category);
    conditions.push(`t.category = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM tickets t ${whereClause}`, params);

  const dataParams = [...params, limit, offset];
  const result = await pool.query(
    `SELECT t.*,
            req_emp.full_name AS requester_name, req_emp.employee_code AS requester_code, req_u.email AS requester_email,
            tech_emp.full_name AS technician_name, tech_u.email AS technician_email,
            a.asset_code, a.asset_name
     FROM tickets t
     JOIN users req_u ON req_u.id = t.requester_id
     LEFT JOIN employees req_emp ON req_emp.user_id = req_u.id
     LEFT JOIN users tech_u ON tech_u.id = t.assigned_to
     LEFT JOIN employees tech_emp ON tech_emp.user_id = tech_u.id
     LEFT JOIN assets a ON a.id = t.asset_id
     ${whereClause}
     ORDER BY ${SORT_FIELDS[sortBy]} ${sortOrder}
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  res.json({
    success: true,
    data: result.rows,
    pagination: buildPaginationMeta(countRes.rows[0].total, page, limit),
  });
});

const getTicketById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const ticketRes = await pool.query(
    `SELECT t.*,
            req_emp.full_name AS requester_name, req_emp.employee_code AS requester_code,
            req_u.email AS requester_email, req_dept.name AS requester_department,
            tech_emp.full_name AS technician_name, tech_u.email AS technician_email,
            a.asset_code, a.asset_name, a.serial_number AS asset_serial
     FROM tickets t
     JOIN users req_u ON req_u.id = t.requester_id
     LEFT JOIN employees req_emp ON req_emp.user_id = req_u.id
     LEFT JOIN departments req_dept ON req_dept.id = req_emp.department_id
     LEFT JOIN users tech_u ON tech_u.id = t.assigned_to
     LEFT JOIN employees tech_emp ON tech_emp.user_id = tech_u.id
     LEFT JOIN assets a ON a.id = t.asset_id
     WHERE t.id = $1`,
    [id]
  );

  if (ticketRes.rowCount === 0) {
    throw new AppError('Ticket not found.', 404);
  }

  const ticket = ticketRes.rows[0];
  if (!canAccessTicket(req.user, ticket)) {
    throw new AppError('You do not have permission to view this ticket.', 403);
  }

  const commentFilter = req.user.role === 'employee' ? 'AND tc.is_internal = FALSE' : '';
  const commentsRes = await pool.query(
    `SELECT tc.*, e.full_name AS author_name, u.role AS author_role
     FROM ticket_comments tc
     JOIN users u ON u.id = tc.author_id
     LEFT JOIN employees e ON e.user_id = u.id
     WHERE tc.ticket_id = $1 ${commentFilter}
     ORDER BY tc.created_at ASC`,
    [id]
  );

  const historyRes = await pool.query(
    `SELECT th.*, e.full_name AS changed_by_name, u.role AS changed_by_role
     FROM ticket_history th
     JOIN users u ON u.id = th.changed_by
     LEFT JOIN employees e ON e.user_id = u.id
     WHERE th.ticket_id = $1
     ORDER BY th.created_at DESC`,
    [id]
  );

  res.json({
    success: true,
    data: {
      ...ticket,
      comments: commentsRes.rows,
      history: historyRes.rows,
    },
  });
});

const createTicket = asyncHandler(async (req, res) => {
  const { title, description, category, priority = 'Medium', issue_type = 'Incident', asset_id = null } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (asset_id) {
      const assetCheck = await client.query('SELECT id FROM assets WHERE id = $1', [asset_id]);
      if (assetCheck.rowCount === 0) {
        throw new AppError('Referenced asset not found.', 404);
      }
    }

    const seqRes = await client.query("SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM tickets");
    const nextNum = String(seqRes.rows[0].next_id).padStart(4, '0');
    const year = new Date().getFullYear();
    const ticketNumber = `TKT-${year}-${nextNum}`;

    const insertRes = await client.query(
      `INSERT INTO tickets (
        ticket_number, title, description, category, priority, issue_type, status, requester_id, asset_id
      ) VALUES ($1, $2, $3, $4, $5, $6, 'Open', $7, $8)
      RETURNING *`,
      [ticketNumber, title.trim(), description.trim(), category, priority, issue_type, req.user.id, asset_id || null]
    );
    const ticket = insertRes.rows[0];

    await client.query(
      `INSERT INTO ticket_history (ticket_id, changed_by, field_name, old_value, new_value, note)
       VALUES ($1, $2, 'status', NULL, 'Open', 'Ticket submitted')`,
      [ticket.id, req.user.id]
    );

    // Notify admins of new ticket
    const admins = await client.query("SELECT id FROM users WHERE role = 'admin' AND is_active = TRUE");
    for (const admin of admins.rows) {
      await createNotification({
        userId: admin.id,
        title: 'New Support Ticket',
        message: `${ticket.ticket_number}: ${ticket.title} (${ticket.priority})`,
        type: ticket.priority === 'Critical' ? 'warning' : 'info',
        entityType: 'ticket',
        entityId: ticket.id,
        client,
      });
    }

    await logAudit({
      actorId: req.user.id,
      action: 'TICKET_CREATED',
      entityType: 'ticket',
      entityId: ticket.id,
      details: { ticket_number: ticket.ticket_number, category, priority },
      ipAddress: req.ip,
      client,
    });

    await client.query('COMMIT');
    res.status(201).json({ success: true, data: ticket });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
});

const assignTicket = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { technician_id } = req.body;

  if (req.user.role === 'it_support' && Number(technician_id) !== req.user.id) {
    throw new AppError('IT Support technicians can only self-assign unassigned tickets.', 403);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const ticketRes = await client.query('SELECT * FROM tickets WHERE id = $1 FOR UPDATE', [id]);
    if (ticketRes.rowCount === 0) {
      throw new AppError('Ticket not found.', 404);
    }
    const ticket = ticketRes.rows[0];

    if (req.user.role === 'it_support' && ticket.assigned_to !== null) {
      throw new AppError('Ticket is already assigned.', 400);
    }

    const techRes = await client.query(
      `SELECT u.id, u.role, u.is_active, e.full_name
       FROM users u
       LEFT JOIN employees e ON e.user_id = u.id
       WHERE u.id = $1`,
      [technician_id]
    );
    if (techRes.rowCount === 0 || !['it_support', 'admin'].includes(techRes.rows[0].role)) {
      throw new AppError('Selected user is not an IT Support technician.', 400);
    }
    if (!techRes.rows[0].is_active) {
      throw new AppError('Selected technician account is inactive.', 400);
    }

    await client.query(
      `UPDATE ticket_assignments SET is_active = FALSE, unassigned_at = NOW()
       WHERE ticket_id = $1 AND is_active = TRUE`,
      [id]
    );

    await client.query(
      `INSERT INTO ticket_assignments (ticket_id, technician_id, assigned_by, is_active)
       VALUES ($1, $2, $3, TRUE)`,
      [id, technician_id, req.user.id]
    );

    const newStatus = ticket.status === 'Open' ? 'Assigned' : ticket.status;
    await client.query(
      `UPDATE tickets SET assigned_to = $1, status = $2, updated_at = NOW() WHERE id = $3`,
      [technician_id, newStatus, id]
    );

    await client.query(
      `INSERT INTO ticket_history (ticket_id, changed_by, field_name, old_value, new_value, note)
       VALUES ($1, $2, 'assigned_to', $3, $4, $5)`,
      [
        id,
        req.user.id,
        ticket.assigned_to ? String(ticket.assigned_to) : 'Unassigned',
        techRes.rows[0].full_name || String(technician_id),
        `Assigned to ${techRes.rows[0].full_name}`,
      ]
    );

    if (newStatus !== ticket.status) {
      await client.query(
        `INSERT INTO ticket_history (ticket_id, changed_by, field_name, old_value, new_value, note)
         VALUES ($1, $2, 'status', $3, $4, 'Status updated on assignment')`,
        [id, req.user.id, ticket.status, newStatus]
      );
    }

    await createNotification({
      userId: technician_id,
      title: 'Ticket Assigned',
      message: `${ticket.ticket_number}: ${ticket.title} has been assigned to you.`,
      type: 'info',
      entityType: 'ticket',
      entityId: ticket.id,
      client,
    });

    await createNotification({
      userId: ticket.requester_id,
      title: 'Ticket Assigned',
      message: `Your ticket ${ticket.ticket_number} has been assigned to ${techRes.rows[0].full_name}.`,
      type: 'info',
      entityType: 'ticket',
      entityId: ticket.id,
      client,
    });

    await logAudit({
      actorId: req.user.id,
      action: 'TICKET_ASSIGNED',
      entityType: 'ticket',
      entityId: ticket.id,
      details: { ticket_number: ticket.ticket_number, technician_id },
      ipAddress: req.ip,
      client,
    });

    await client.query('COMMIT');
    res.json({ success: true, message: 'Ticket assigned successfully.' });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
});

const updateTicket = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, priority, resolution_notes, note } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const ticketRes = await client.query('SELECT * FROM tickets WHERE id = $1 FOR UPDATE', [id]);
    if (ticketRes.rowCount === 0) {
      throw new AppError('Ticket not found.', 404);
    }
    const ticket = ticketRes.rows[0];

    if (req.user.role === 'employee') {
      throw new AppError('Employees cannot modify ticket status or priority directly.', 403);
    }
    if (req.user.role === 'it_support' && ticket.assigned_to !== req.user.id) {
      throw new AppError('You can only update tickets assigned to you.', 403);
    }
    if (priority && req.user.role !== 'admin') {
      throw new AppError('Only administrators can change ticket priority.', 403);
    }

    const nextStatus = status || ticket.status;
    const nextPriority = priority || ticket.priority;
    const nextResolution = resolution_notes !== undefined ? resolution_notes : ticket.resolution_notes;

    const resolvedAt =
      nextStatus === 'Resolved' && ticket.status !== 'Resolved' ? new Date() : ticket.resolved_at;
    const closedAt = nextStatus === 'Closed' && ticket.status !== 'Closed' ? new Date() : ticket.closed_at;

    const updatedRes = await client.query(
      `UPDATE tickets
       SET status = $1, priority = $2, resolution_notes = $3,
           resolved_at = $4, closed_at = $5, updated_at = NOW()
       WHERE id = $6
       RETURNING *`,
      [nextStatus, nextPriority, nextResolution, resolvedAt, closedAt, id]
    );

    if (status && status !== ticket.status) {
      await client.query(
        `INSERT INTO ticket_history (ticket_id, changed_by, field_name, old_value, new_value, note)
         VALUES ($1, $2, 'status', $3, $4, $5)`,
        [id, req.user.id, ticket.status, status, note || null]
      );

      await createNotification({
        userId: ticket.requester_id,
        title: `Ticket ${status}`,
        message: `Your ticket ${ticket.ticket_number} is now ${status}.`,
        type: status === 'Resolved' ? 'success' : 'info',
        entityType: 'ticket',
        entityId: ticket.id,
        client,
      });
    }

    if (priority && priority !== ticket.priority) {
      await client.query(
        `INSERT INTO ticket_history (ticket_id, changed_by, field_name, old_value, new_value, note)
         VALUES ($1, $2, 'priority', $3, $4, $5)`,
        [id, req.user.id, ticket.priority, priority, note || null]
      );
    }

    await logAudit({
      actorId: req.user.id,
      action: 'TICKET_UPDATED',
      entityType: 'ticket',
      entityId: ticket.id,
      details: { status: nextStatus, priority: nextPriority },
      ipAddress: req.ip,
      client,
    });

    await client.query('COMMIT');
    res.json({ success: true, data: updatedRes.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
});

const addComment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { body: commentBody, is_internal = false } = req.body;

  const ticketRes = await pool.query('SELECT * FROM tickets WHERE id = $1', [id]);
  if (ticketRes.rowCount === 0) {
    throw new AppError('Ticket not found.', 404);
  }
  const ticket = ticketRes.rows[0];

  if (!canAccessTicket(req.user, ticket)) {
    throw new AppError('You do not have permission to comment on this ticket.', 403);
  }

  const internalFlag = req.user.role === 'employee' ? false : Boolean(is_internal);

  const insertRes = await pool.query(
    `INSERT INTO ticket_comments (ticket_id, author_id, body, is_internal)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [id, req.user.id, commentBody.trim(), internalFlag]
  );

  if (!internalFlag && ticket.requester_id !== req.user.id) {
    await createNotification({
      userId: ticket.requester_id,
      title: 'New Ticket Comment',
      message: `New reply on ${ticket.ticket_number}.`,
      type: 'info',
      entityType: 'ticket',
      entityId: ticket.id,
    });
  } else if (ticket.assigned_to && ticket.assigned_to !== req.user.id) {
    await createNotification({
      userId: ticket.assigned_to,
      title: 'New Ticket Comment',
      message: `New reply on ${ticket.ticket_number}.`,
      type: 'info',
      entityType: 'ticket',
      entityId: ticket.id,
    });
  }

  res.status(201).json({ success: true, data: insertRes.rows[0] });
});

module.exports = {
  listTickets,
  getTicketById,
  createTicket,
  assignTicket,
  updateTicket,
  addComment,
};
