const pool = require('../db/pool');
const asyncHandler = require('../utils/asyncHandler');

const getAdminDashboard = asyncHandler(async (req, res) => {
  const [
    empStats,
    ticketStats,
    assetStats,
    byStatus,
    byPriority,
    monthlyTrends,
    techWorkload,
    recentTickets,
  ] = await Promise.all([
    pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE u.role = 'employee')::int AS total_employees,
        COUNT(*) FILTER (WHERE u.role = 'employee' AND e.account_status = 'active')::int AS active_employees,
        COUNT(*) FILTER (WHERE u.role = 'it_support')::int AS total_support_staff,
        COUNT(*)::int AS total_users
      FROM employees e
      JOIN users u ON u.id = e.user_id
    `),
    pool.query(`
      SELECT
        COUNT(*)::int AS total_tickets,
        COUNT(*) FILTER (WHERE status = 'Open')::int AS open_tickets,
        COUNT(*) FILTER (WHERE status IN ('Assigned', 'In Progress', 'Pending'))::int AS in_progress_tickets,
        COUNT(*) FILTER (WHERE status IN ('Resolved', 'Closed'))::int AS resolved_tickets
      FROM tickets
    `),
    pool.query(`
      SELECT
        COUNT(*)::int AS total_assets,
        COUNT(*) FILTER (WHERE status = 'Allocated')::int AS allocated_assets,
        COUNT(*) FILTER (WHERE status = 'Available')::int AS available_assets,
        COUNT(*) FILTER (WHERE status = 'Under Maintenance')::int AS maintenance_assets
      FROM assets
    `),
    pool.query(`
      SELECT status, COUNT(*)::int AS count
      FROM tickets
      GROUP BY status
    `),
    pool.query(`
      SELECT priority, COUNT(*)::int AS count
      FROM tickets
      GROUP BY priority
    `),
    pool.query(`
      SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'Mon YYYY') AS month,
             DATE_TRUNC('month', created_at) AS month_date,
             COUNT(*)::int AS total,
             COUNT(*) FILTER (WHERE status IN ('Resolved', 'Closed'))::int AS resolved
      FROM tickets
      WHERE created_at >= NOW() - INTERVAL '6 months'
      GROUP BY DATE_TRUNC('month', created_at)
      ORDER BY month_date ASC
    `),
    pool.query(`
      SELECT e.full_name AS technician_name,
             COUNT(t.id) FILTER (WHERE t.status IN ('Assigned', 'In Progress', 'Pending'))::int AS active,
             COUNT(t.id) FILTER (WHERE t.status IN ('Resolved', 'Closed'))::int AS resolved
      FROM employees e
      JOIN users u ON u.id = e.user_id
      LEFT JOIN tickets t ON t.assigned_to = u.id
      WHERE u.role = 'it_support'
      GROUP BY e.id, e.full_name
      ORDER BY active DESC, e.full_name ASC
    `),
    pool.query(`
      SELECT t.id, t.ticket_number, t.title, t.priority, t.status, t.created_at,
             e.full_name AS requester_name
      FROM tickets t
      JOIN users u ON u.id = t.requester_id
      LEFT JOIN employees e ON e.user_id = u.id
      ORDER BY t.created_at DESC
      LIMIT 6
    `),
  ]);

  res.json({
    success: true,
    data: {
      metrics: {
        ...empStats.rows[0],
        ...ticketStats.rows[0],
        ...assetStats.rows[0],
      },
      charts: {
        ticketsByStatus: byStatus.rows,
        ticketsByPriority: byPriority.rows,
        monthlyTrends: monthlyTrends.rows,
        technicianWorkload: techWorkload.rows,
      },
      recentTickets: recentTickets.rows,
    },
  });
});

const getEmployeeDashboard = asyncHandler(async (req, res) => {
  const [ticketStats, assetCount, recentTickets] = await Promise.all([
    pool.query(
      `SELECT
         COUNT(*)::int AS total_tickets,
         COUNT(*) FILTER (WHERE status = 'Open')::int AS open_tickets,
         COUNT(*) FILTER (WHERE status IN ('Assigned', 'In Progress', 'Pending'))::int AS in_progress_tickets,
         COUNT(*) FILTER (WHERE status IN ('Resolved', 'Closed'))::int AS resolved_tickets
       FROM tickets WHERE requester_id = $1`,
      [req.user.id]
    ),
    pool.query(
      `SELECT COUNT(*)::int AS assigned_assets
       FROM asset_allocations aa
       JOIN employees e ON e.id = aa.employee_id
       WHERE e.user_id = $1 AND aa.status = 'Active'`,
      [req.user.id]
    ),
    pool.query(
      `SELECT t.id, t.ticket_number, t.title, t.category, t.priority, t.status, t.created_at,
              tech_emp.full_name AS technician_name
       FROM tickets t
       LEFT JOIN users tech_u ON tech_u.id = t.assigned_to
       LEFT JOIN employees tech_emp ON tech_emp.user_id = tech_u.id
       WHERE t.requester_id = $1
       ORDER BY t.created_at DESC
       LIMIT 6`,
      [req.user.id]
    ),
  ]);

  res.json({
    success: true,
    data: {
      metrics: {
        ...ticketStats.rows[0],
        ...assetCount.rows[0],
      },
      recentTickets: recentTickets.rows,
    },
  });
});

const getSupportDashboard = asyncHandler(async (req, res) => {
  const [stats, recentAssigned] = await Promise.all([
    pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE assigned_to = $1)::int AS my_total,
         COUNT(*) FILTER (WHERE assigned_to = $1 AND status IN ('Assigned', 'In Progress', 'Pending'))::int AS my_active,
         COUNT(*) FILTER (WHERE assigned_to = $1 AND status IN ('Resolved', 'Closed'))::int AS my_resolved,
         COUNT(*) FILTER (WHERE assigned_to IS NULL AND status = 'Open')::int AS unassigned_open
       FROM tickets`,
      [req.user.id]
    ),
    pool.query(
      `SELECT t.id, t.ticket_number, t.title, t.category, t.priority, t.status, t.created_at,
              req_emp.full_name AS requester_name
       FROM tickets t
       JOIN users req_u ON req_u.id = t.requester_id
       LEFT JOIN employees req_emp ON req_emp.user_id = req_u.id
       WHERE t.assigned_to = $1 OR (t.assigned_to IS NULL AND t.status = 'Open')
       ORDER BY CASE WHEN t.priority = 'Critical' THEN 1 WHEN t.priority = 'High' THEN 2 WHEN t.priority = 'Medium' THEN 3 ELSE 4 END, t.created_at DESC
       LIMIT 8`,
      [req.user.id]
    ),
  ]);

  res.json({
    success: true,
    data: {
      metrics: stats.rows[0],
      recentTickets: recentAssigned.rows,
    },
  });
});

const getReports = asyncHandler(async (req, res) => {
  const [
    ticketStatusReport,
    technicianPerformanceReport,
    employeeTicketReport,
    assetAllocationReport,
    availableAssetReport,
    monthlyTicketReport,
  ] = await Promise.all([
    pool.query(`
      SELECT status, priority, COUNT(*)::int AS count
      FROM tickets
      GROUP BY status, priority
      ORDER BY status, priority
    `),
    pool.query(`
      SELECT e.employee_code, e.full_name AS technician_name,
             COUNT(t.id)::int AS total_assigned,
             COUNT(t.id) FILTER (WHERE t.status IN ('Resolved', 'Closed'))::int AS resolved_count,
             COUNT(t.id) FILTER (WHERE t.status IN ('Assigned', 'In Progress', 'Pending'))::int AS open_count
      FROM employees e
      JOIN users u ON u.id = e.user_id
      LEFT JOIN tickets t ON t.assigned_to = u.id
      WHERE u.role = 'it_support'
      GROUP BY e.id, e.employee_code, e.full_name
      ORDER BY resolved_count DESC
    `),
    pool.query(`
      SELECT e.employee_code, e.full_name AS employee_name, d.name AS department_name,
             COUNT(t.id)::int AS total_tickets,
             COUNT(t.id) FILTER (WHERE t.status IN ('Resolved', 'Closed'))::int AS resolved_tickets
      FROM employees e
      JOIN users u ON u.id = e.user_id
      LEFT JOIN departments d ON d.id = e.department_id
      LEFT JOIN tickets t ON t.requester_id = u.id
      GROUP BY e.id, e.employee_code, e.full_name, d.name
      HAVING COUNT(t.id) > 0
      ORDER BY total_tickets DESC
    `),
    pool.query(`
      SELECT a.asset_code, a.asset_name, a.category, a.serial_number,
             e.full_name AS employee_name, e.employee_code,
             aa.allocation_date, aa.expected_return_date
      FROM asset_allocations aa
      JOIN assets a ON a.id = aa.asset_id
      JOIN employees e ON e.id = aa.employee_id
      WHERE aa.status = 'Active'
      ORDER BY aa.allocation_date DESC
    `),
    pool.query(`
      SELECT asset_code, asset_name, category, brand, model, serial_number, condition, warranty_expiry
      FROM assets
      WHERE status = 'Available'
      ORDER BY category, asset_name
    `),
    pool.query(`
      SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'YYYY-MM') AS month,
             COUNT(*)::int AS total_created,
             COUNT(*) FILTER (WHERE status IN ('Resolved', 'Closed'))::int AS total_resolved
      FROM tickets
      GROUP BY DATE_TRUNC('month', created_at)
      ORDER BY DATE_TRUNC('month', created_at) DESC
      LIMIT 12
    `),
  ]);

  res.json({
    success: true,
    data: {
      ticketStatusReport: ticketStatusReport.rows,
      technicianPerformanceReport: technicianPerformanceReport.rows,
      employeeTicketReport: employeeTicketReport.rows,
      assetAllocationReport: assetAllocationReport.rows,
      availableAssetReport: availableAssetReport.rows,
      monthlyTicketReport: monthlyTicketReport.rows,
    },
  });
});

module.exports = {
  getAdminDashboard,
  getEmployeeDashboard,
  getSupportDashboard,
  getReports,
};
