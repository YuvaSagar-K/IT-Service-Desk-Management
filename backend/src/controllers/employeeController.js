const bcrypt = require('bcrypt');
const pool = require('../db/pool');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { logAudit } = require('../utils/auditLogger');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const SORT_FIELDS = {
  full_name: 'e.full_name',
  employee_code: 'e.employee_code',
  joining_date: 'e.joining_date',
  created_at: 'e.created_at',
  account_status: 'e.account_status',
};

const listDepartments = asyncHandler(async (req, res) => {
  const result = await pool.query('SELECT id, name, description FROM departments ORDER BY name ASC');
  res.json({ success: true, data: result.rows });
});

const listEmployees = asyncHandler(async (req, res) => {
  const { page, limit, offset, sortBy, sortOrder } = parsePagination(
    req.query,
    Object.keys(SORT_FIELDS),
    'created_at'
  );
  const { search, department_id, status, role } = req.query;

  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search.trim()}%`);
    conditions.push(`(e.full_name ILIKE $${params.length} OR e.employee_code ILIKE $${params.length} OR u.email ILIKE $${params.length} OR e.designation ILIKE $${params.length})`);
  }
  if (department_id) {
    params.push(parseInt(department_id, 10));
    conditions.push(`e.department_id = $${params.length}`);
  }
  if (status && ['active', 'inactive'].includes(status)) {
    params.push(status);
    conditions.push(`e.account_status = $${params.length}`);
  }
  if (role && ['admin', 'employee', 'it_support'].includes(role)) {
    params.push(role);
    conditions.push(`u.role = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM employees e
     JOIN users u ON u.id = e.user_id
     ${whereClause}`,
    params
  );

  const dataParams = [...params, limit, offset];
  const result = await pool.query(
    `SELECT e.id, e.user_id, e.employee_code, e.full_name, e.phone,
            e.department_id, d.name AS department_name, e.designation,
            e.joining_date, e.support_categories, e.account_status,
            e.created_at, u.email, u.role, u.is_active, u.last_login_at
     FROM employees e
     JOIN users u ON u.id = e.user_id
     LEFT JOIN departments d ON d.id = e.department_id
     ${whereClause}
     ORDER BY ${SORT_FIELDS[sortBy]} ${sortOrder}
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  res.json({
    success: true,
    data: result.rows,
    pagination: buildPaginationMeta(countResult.rows[0].total, page, limit),
  });
});

const getEmployeeById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await pool.query(
    `SELECT e.id, e.user_id, e.employee_code, e.full_name, e.phone,
            e.department_id, d.name AS department_name, e.designation,
            e.joining_date, e.support_categories, e.account_status,
            e.created_at, u.email, u.role, u.is_active
     FROM employees e
     JOIN users u ON u.id = e.user_id
     LEFT JOIN departments d ON d.id = e.department_id
     WHERE e.id = $1`,
    [id]
  );

  if (result.rowCount === 0) {
    throw new AppError('Employee not found.', 404);
  }

  res.json({ success: true, data: result.rows[0] });
});

const createEmployee = asyncHandler(async (req, res) => {
  const {
    email,
    password,
    employee_code,
    full_name,
    phone,
    department_id,
    designation,
    joining_date,
    role = 'employee',
    support_categories = [],
  } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const dupEmail = await client.query('SELECT 1 FROM users WHERE LOWER(email) = LOWER($1)', [email]);
    if (dupEmail.rowCount > 0) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const dupCode = await client.query('SELECT 1 FROM employees WHERE LOWER(employee_code) = LOWER($1)', [employee_code]);
    if (dupCode.rowCount > 0) {
      throw new AppError('An employee with this Employee ID already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userRes = await client.query(
      'INSERT INTO users (email, password_hash, role, is_active) VALUES ($1, $2, $3, TRUE) RETURNING id, email, role',
      [email.toLowerCase(), passwordHash, role]
    );
    const userId = userRes.rows[0].id;

    const empRes = await client.query(
      `INSERT INTO employees (
        user_id, employee_code, full_name, phone, department_id, designation, joining_date, support_categories, account_status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'active')
      RETURNING *`,
      [
        userId,
        employee_code.trim(),
        full_name.trim(),
        phone || null,
        department_id || null,
        designation.trim(),
        joining_date || new Date().toISOString().slice(0, 10),
        Array.isArray(support_categories) ? support_categories : [],
      ]
    );

    await logAudit({
      actorId: req.user.id,
      action: 'EMPLOYEE_CREATED',
      entityType: 'employee',
      entityId: empRes.rows[0].id,
      details: { employee_code, role, email },
      ipAddress: req.ip,
      client,
    });

    await client.query('COMMIT');
    res.status(201).json({
      success: true,
      data: { ...empRes.rows[0], email: userRes.rows[0].email, role: userRes.rows[0].role },
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
});

const updateEmployee = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { full_name, phone, department_id, designation, joining_date, role, support_categories } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const existing = await client.query('SELECT * FROM employees WHERE id = $1', [id]);
    if (existing.rowCount === 0) {
      throw new AppError('Employee not found.', 404);
    }
    const emp = existing.rows[0];

    if (role) {
      await client.query('UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2', [role, emp.user_id]);
    }

    const updated = await client.query(
      `UPDATE employees
       SET full_name = COALESCE($1, full_name),
           phone = COALESCE($2, phone),
           department_id = COALESCE($3, department_id),
           designation = COALESCE($4, designation),
           joining_date = COALESCE($5, joining_date),
           support_categories = COALESCE($6, support_categories),
           updated_at = NOW()
       WHERE id = $7
       RETURNING *`,
      [
        full_name || null,
        phone !== undefined ? phone : null,
        department_id || null,
        designation || null,
        joining_date || null,
        Array.isArray(support_categories) ? support_categories : null,
        id,
      ]
    );

    await logAudit({
      actorId: req.user.id,
      action: 'EMPLOYEE_UPDATED',
      entityType: 'employee',
      entityId: Number(id),
      details: { updatedFields: Object.keys(req.body) },
      ipAddress: req.ip,
      client,
    });

    await client.query('COMMIT');
    res.json({ success: true, data: updated.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
});

const toggleEmployeeStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { account_status } = req.body;
  if (!['active', 'inactive'].includes(account_status)) {
    throw new AppError('account_status must be active or inactive.', 400);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const empRes = await client.query('SELECT id, user_id FROM employees WHERE id = $1', [id]);
    if (empRes.rowCount === 0) {
      throw new AppError('Employee not found.', 404);
    }

    if (empRes.rows[0].user_id === req.user.id && account_status === 'inactive') {
      throw new AppError('You cannot deactivate your own administrator account.', 400);
    }

    await client.query('UPDATE employees SET account_status = $1, updated_at = NOW() WHERE id = $2', [
      account_status,
      id,
    ]);
    await client.query('UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2', [
      account_status === 'active',
      empRes.rows[0].user_id,
    ]);

    await logAudit({
      actorId: req.user.id,
      action: account_status === 'active' ? 'EMPLOYEE_REACTIVATED' : 'EMPLOYEE_DEACTIVATED',
      entityType: 'employee',
      entityId: Number(id),
      details: { account_status },
      ipAddress: req.ip,
      client,
    });

    await client.query('COMMIT');
    res.json({ success: true, message: `Account marked as ${account_status}.` });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
});

const listSupportStaff = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, ['full_name'], 'full_name');
  const { search, status } = req.query;

  const conditions = [`u.role = 'it_support'`];
  const params = [];

  if (search) {
    params.push(`%${search.trim()}%`);
    conditions.push(`(e.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR e.employee_code ILIKE $${params.length})`);
  }
  if (status && ['active', 'inactive'].includes(status)) {
    params.push(status);
    conditions.push(`e.account_status = $${params.length}`);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const countRes = await pool.query(
    `SELECT COUNT(*)::int AS total FROM employees e JOIN users u ON u.id = e.user_id ${whereClause}`,
    params
  );

  const dataParams = [...params, limit, offset];
  const result = await pool.query(
    `SELECT e.id, e.user_id, e.employee_code, e.full_name, e.phone, e.designation,
            e.department_id, d.name AS department_name, e.support_categories, e.account_status,
            u.email, u.is_active,
            COUNT(t.id) FILTER (WHERE t.status IN ('Assigned', 'In Progress', 'Pending'))::int AS active_tickets,
            COUNT(t.id) FILTER (WHERE t.status IN ('Resolved', 'Closed'))::int AS resolved_tickets,
            COUNT(t.id)::int AS total_assigned_tickets
     FROM employees e
     JOIN users u ON u.id = e.user_id
     LEFT JOIN departments d ON d.id = e.department_id
     LEFT JOIN tickets t ON t.assigned_to = u.id
     ${whereClause}
     GROUP BY e.id, d.name, u.email, u.is_active
     ORDER BY e.full_name ASC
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
  listDepartments,
  listEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  toggleEmployeeStatus,
  listSupportStaff,
};
