const pool = require('../db/pool');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { logAudit, createNotification } = require('../utils/auditLogger');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

const SORT_FIELDS = {
  created_at: 'a.created_at',
  asset_code: 'a.asset_code',
  asset_name: 'a.asset_name',
  status: 'a.status',
  warranty_expiry: 'a.warranty_expiry',
};

const listAssets = asyncHandler(async (req, res) => {
  const { page, limit, offset, sortBy, sortOrder } = parsePagination(
    req.query,
    Object.keys(SORT_FIELDS),
    'created_at'
  );
  const { search, category, status } = req.query;

  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search.trim()}%`);
    conditions.push(`(a.asset_code ILIKE $${params.length} OR a.asset_name ILIKE $${params.length} OR a.serial_number ILIKE $${params.length} OR a.brand ILIKE $${params.length} OR a.model ILIKE $${params.length})`);
  }
  if (category) {
    params.push(category);
    conditions.push(`a.category = $${params.length}`);
  }
  if (status) {
    params.push(status);
    conditions.push(`a.status = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM assets a ${whereClause}`, params);

  const dataParams = [...params, limit, offset];
  const result = await pool.query(
    `SELECT a.*,
            aa.id AS active_allocation_id,
            aa.employee_id AS allocated_to_employee_id,
            aa.allocation_date,
            aa.expected_return_date,
            e.full_name AS allocated_to_name,
            e.employee_code AS allocated_to_code
     FROM assets a
     LEFT JOIN asset_allocations aa ON aa.asset_id = a.id AND aa.status = 'Active'
     LEFT JOIN employees e ON e.id = aa.employee_id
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

const getMyAssets = asyncHandler(async (req, res) => {
  const result = await pool.query(
    `SELECT aa.id AS allocation_id, aa.allocation_date, aa.expected_return_date,
            aa.actual_return_date, aa.condition_on_issue, aa.condition_on_return,
            aa.status AS allocation_status, aa.notes,
            a.id AS asset_id, a.asset_code, a.asset_name, a.category, a.brand, a.model,
            a.serial_number, a.warranty_expiry, a.condition, a.status AS asset_status
     FROM asset_allocations aa
     JOIN assets a ON a.id = aa.asset_id
     JOIN employees e ON e.id = aa.employee_id
     WHERE e.user_id = $1
     ORDER BY aa.status ASC, aa.allocation_date DESC`,
    [req.user.id]
  );

  res.json({ success: true, data: result.rows });
});

const getAssetById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const assetRes = await pool.query('SELECT * FROM assets WHERE id = $1', [id]);
  if (assetRes.rowCount === 0) {
    throw new AppError('Asset not found.', 404);
  }

  const historyRes = await pool.query(
    `SELECT aa.*, e.full_name AS employee_name, e.employee_code,
            alloc_u.email AS allocated_by_email
     FROM asset_allocations aa
     JOIN employees e ON e.id = aa.employee_id
     JOIN users alloc_u ON alloc_u.id = aa.allocated_by
     WHERE aa.asset_id = $1
     ORDER BY aa.created_at DESC`,
    [id]
  );

  res.json({
    success: true,
    data: {
      ...assetRes.rows[0],
      allocations: historyRes.rows,
    },
  });
});

const createAsset = asyncHandler(async (req, res) => {
  const {
    asset_code,
    asset_name,
    category,
    brand,
    model,
    serial_number,
    purchase_date,
    warranty_expiry,
    condition = 'New',
    status = 'Available',
    description,
  } = req.body;

  const dup = await pool.query(
    'SELECT id FROM assets WHERE LOWER(asset_code) = LOWER($1) OR LOWER(serial_number) = LOWER($2)',
    [asset_code, serial_number]
  );
  if (dup.rowCount > 0) {
    throw new AppError('Asset ID or Serial Number already exists.', 409);
  }

  const insertRes = await pool.query(
    `INSERT INTO assets (
      asset_code, asset_name, category, brand, model, serial_number,
      purchase_date, warranty_expiry, condition, status, description
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
    RETURNING *`,
    [
      asset_code.trim(),
      asset_name.trim(),
      category,
      brand.trim(),
      model.trim(),
      serial_number.trim(),
      purchase_date || null,
      warranty_expiry || null,
      condition,
      status,
      description || null,
    ]
  );

  await logAudit({
    actorId: req.user.id,
    action: 'ASSET_CREATED',
    entityType: 'asset',
    entityId: insertRes.rows[0].id,
    details: { asset_code, serial_number, category },
    ipAddress: req.ip,
  });

  res.status(201).json({ success: true, data: insertRes.rows[0] });
});

const updateAsset = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    asset_name,
    category,
    brand,
    model,
    purchase_date,
    warranty_expiry,
    condition,
    status,
    description,
  } = req.body;

  const existing = await pool.query('SELECT * FROM assets WHERE id = $1', [id]);
  if (existing.rowCount === 0) {
    throw new AppError('Asset not found.', 404);
  }

  if (existing.rows[0].status === 'Allocated' && status && status !== 'Allocated') {
    throw new AppError('Process the asset return before changing status from Allocated.', 400);
  }

  const updated = await pool.query(
    `UPDATE assets
     SET asset_name = COALESCE($1, asset_name),
         category = COALESCE($2, category),
         brand = COALESCE($3, brand),
         model = COALESCE($4, model),
         purchase_date = COALESCE($5, purchase_date),
         warranty_expiry = COALESCE($6, warranty_expiry),
         condition = COALESCE($7, condition),
         status = COALESCE($8, status),
         description = COALESCE($9, description),
         updated_at = NOW()
     WHERE id = $10
     RETURNING *`,
    [
      asset_name || null,
      category || null,
      brand || null,
      model || null,
      purchase_date || null,
      warranty_expiry || null,
      condition || null,
      status || null,
      description !== undefined ? description : null,
      id,
    ]
  );

  await logAudit({
    actorId: req.user.id,
    action: 'ASSET_UPDATED',
    entityType: 'asset',
    entityId: Number(id),
    details: { updatedFields: Object.keys(req.body) },
    ipAddress: req.ip,
  });

  res.json({ success: true, data: updated.rows[0] });
});

const allocateAsset = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { employee_id, allocation_date, expected_return_date, condition_on_issue, notes } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const assetRes = await client.query('SELECT * FROM assets WHERE id = $1 FOR UPDATE', [id]);
    if (assetRes.rowCount === 0) {
      throw new AppError('Asset not found.', 404);
    }
    const asset = assetRes.rows[0];

    if (asset.status !== 'Available') {
      throw new AppError(`Cannot allocate asset with status "${asset.status}". Only Available assets can be allocated.`, 400);
    }

    const empRes = await client.query(
      'SELECT id, user_id, full_name, account_status FROM employees WHERE id = $1',
      [employee_id]
    );
    if (empRes.rowCount === 0) {
      throw new AppError('Employee not found.', 404);
    }
    if (empRes.rows[0].account_status !== 'active') {
      throw new AppError('Cannot allocate asset to an inactive employee.', 400);
    }

    const allocRes = await client.query(
      `INSERT INTO asset_allocations (
        asset_id, employee_id, allocated_by, allocation_date, expected_return_date, condition_on_issue, notes, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'Active')
      RETURNING *`,
      [
        id,
        employee_id,
        req.user.id,
        allocation_date || new Date().toISOString().slice(0, 10),
        expected_return_date || null,
        condition_on_issue || asset.condition,
        notes || null,
      ]
    );

    await client.query("UPDATE assets SET status = 'Allocated', updated_at = NOW() WHERE id = $1", [id]);

    await createNotification({
      userId: empRes.rows[0].user_id,
      title: 'Asset Allocated',
      message: `${asset.asset_name} (${asset.asset_code}) has been allocated to you.`,
      type: 'info',
      entityType: 'asset',
      entityId: asset.id,
      client,
    });

    await logAudit({
      actorId: req.user.id,
      action: 'ASSET_ALLOCATED',
      entityType: 'asset_allocation',
      entityId: allocRes.rows[0].id,
      details: { asset_id: asset.id, asset_code: asset.asset_code, employee_id },
      ipAddress: req.ip,
      client,
    });

    await client.query('COMMIT');
    res.status(201).json({ success: true, data: allocRes.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
});

const returnAsset = asyncHandler(async (req, res) => {
  const { allocationId } = req.params;
  const { actual_return_date, condition_on_return = 'Good', notes } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const allocRes = await client.query(
      'SELECT * FROM asset_allocations WHERE id = $1 FOR UPDATE',
      [allocationId]
    );
    if (allocRes.rowCount === 0) {
      throw new AppError('Allocation record not found.', 404);
    }
    const alloc = allocRes.rows[0];
    if (alloc.status !== 'Active') {
      throw new AppError('This asset allocation has already been returned.', 400);
    }

    const updatedAlloc = await client.query(
      `UPDATE asset_allocations
       SET actual_return_date = $1,
           condition_on_return = $2,
           notes = COALESCE($3, notes),
           status = 'Returned',
           updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [
        actual_return_date || new Date().toISOString().slice(0, 10),
        condition_on_return,
        notes || null,
        allocationId,
      ]
    );

    const nextAssetStatus = ['Damaged', 'Needs Repair'].includes(condition_on_return)
      ? 'Under Maintenance'
      : 'Available';

    await client.query(
      'UPDATE assets SET status = $1, condition = $2, updated_at = NOW() WHERE id = $3',
      [nextAssetStatus, condition_on_return, alloc.asset_id]
    );

    await logAudit({
      actorId: req.user.id,
      action: 'ASSET_RETURNED',
      entityType: 'asset_allocation',
      entityId: alloc.id,
      details: { asset_id: alloc.asset_id, condition_on_return, nextAssetStatus },
      ipAddress: req.ip,
      client,
    });

    await client.query('COMMIT');
    res.json({ success: true, data: updatedAlloc.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
});

const listAllocations = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query, ['created_at'], 'created_at');
  const { status } = req.query;

  const conditions = [];
  const params = [];
  if (status && ['Active', 'Returned'].includes(status)) {
    params.push(status);
    conditions.push(`aa.status = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM asset_allocations aa ${whereClause}`, params);

  const dataParams = [...params, limit, offset];
  const result = await pool.query(
    `SELECT aa.*, a.asset_code, a.asset_name, a.category, a.serial_number,
            e.full_name AS employee_name, e.employee_code
     FROM asset_allocations aa
     JOIN assets a ON a.id = aa.asset_id
     JOIN employees e ON e.id = aa.employee_id
     ${whereClause}
     ORDER BY aa.created_at DESC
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
  listAssets,
  getMyAssets,
  getAssetById,
  createAsset,
  updateAsset,
  allocateAsset,
  returnAsset,
  listAllocations,
};
