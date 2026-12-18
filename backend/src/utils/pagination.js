function parsePagination(query, allowedSortFields = ['created_at'], defaultSort = 'created_at') {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const offset = (page - 1) * limit;

  const sortBy = allowedSortFields.includes(query.sortBy) ? query.sortBy : defaultSort;
  const sortOrder = String(query.sortOrder || '').toLowerCase() === 'asc' ? 'ASC' : 'DESC';

  return { page, limit, offset, sortBy, sortOrder };
}

function buildPaginationMeta(total, page, limit) {
  return {
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

module.exports = { parsePagination, buildPaginationMeta };
