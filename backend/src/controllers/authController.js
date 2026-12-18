const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { logAudit } = require('../utils/auditLogger');

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const result = await pool.query(
    `SELECT u.id, u.email, u.password_hash, u.role, u.is_active,
            e.id AS employee_id, e.employee_code, e.full_name, e.phone,
            e.department_id, d.name AS department_name, e.designation, e.account_status
     FROM users u
     LEFT JOIN employees e ON e.user_id = u.id
     LEFT JOIN departments d ON d.id = e.department_id
     WHERE LOWER(u.email) = LOWER($1)`,
    [email]
  );

  if (result.rowCount === 0) {
    throw new AppError('Invalid email or password.', 401);
  }

  const user = result.rows[0];
  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.is_active || user.account_status === 'inactive') {
    throw new AppError('Your account has been deactivated. Please contact IT Administration.', 403);
  }

  await pool.query('UPDATE users SET last_login_at = NOW(), updated_at = NOW() WHERE id = $1', [user.id]);

  const token = jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );

  await logAudit({
    actorId: user.id,
    action: 'USER_LOGIN',
    entityType: 'user',
    entityId: user.id,
    details: { role: user.role },
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    data: {
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        employee_id: user.employee_id,
        employee_code: user.employee_code,
        full_name: user.full_name,
        phone: user.phone,
        department_id: user.department_id,
        department_name: user.department_name,
        designation: user.designation,
      },
    },
  });
});

const getMe = asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT u.id, u.email, u.role, u.is_active, u.last_login_at,
            e.id AS employee_id, e.employee_code, e.full_name, e.phone,
            e.department_id, d.name AS department_name, e.designation, e.joining_date,
            e.support_categories, e.account_status
     FROM users u
     LEFT JOIN employees e ON e.user_id = u.id
     LEFT JOIN departments d ON d.id = e.department_id
     WHERE u.id = $1`,
    [req.user.id]
  );

  res.json({
    success: true,
    data: result.rows[0],
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { full_name, phone } = req.body;
  const result = await pool.query(
    `UPDATE employees
     SET full_name = COALESCE($1, full_name),
         phone = COALESCE($2, phone),
         updated_at = NOW()
     WHERE user_id = $3
     RETURNING id, employee_code, full_name, phone, department_id, designation`,
    [full_name || null, phone !== undefined ? phone : null, req.user.id]
  );

  await logAudit({
    actorId: req.user.id,
    action: 'PROFILE_UPDATED',
    entityType: 'employee',
    entityId: result.rows[0]?.id || null,
    details: { updatedFields: Object.keys(req.body) },
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    data: result.rows[0],
  });
});

const logout = asyncHandler(async (req, res) => {
  await logAudit({
    actorId: req.user.id,
    action: 'USER_LOGOUT',
    entityType: 'user',
    entityId: req.user.id,
    ipAddress: req.ip,
  });

  res.json({ success: true, message: 'Logged out successfully.' });
});

module.exports = { login, getMe, updateProfile, logout };
