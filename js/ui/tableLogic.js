// Чистая логика пагинации для DataTable (ui/table.js) — вынесена отдельно,
// чтобы тестировать без DOM.

export function computePageInfo({ total = 0, limit = 25, offset = 0 }) {
  const safeLimit = limit > 0 ? limit : 1;
  const currentPage = Math.floor(offset / safeLimit) + 1;
  const pageCount = Math.max(1, Math.ceil(total / safeLimit));
  return {
    currentPage,
    pageCount,
    hasPrev: offset > 0,
    hasNext: offset + safeLimit < total,
  };
}

export function nextOffset(offset, limit) {
  return offset + limit;
}

export function prevOffset(offset, limit) {
  return Math.max(0, offset - limit);
}
