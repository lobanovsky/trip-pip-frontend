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

export function sortState(currentSort, { asc, desc, initial } = {}) {
  if (currentSort === desc) return { active: true, direction: 'descending', indicator: '↓' };
  if (currentSort === asc) return { active: true, direction: 'ascending', indicator: '↑' };
  if (initial && currentSort === initial) return { active: true, direction: 'other', indicator: '↑' };
  return { active: false, direction: 'none', indicator: '↕' };
}

export function nextSort(currentSort, { asc, desc, initial } = {}) {
  if (currentSort === asc) return desc;
  if (currentSort === desc) return asc;
  if (initial && currentSort === initial) return desc;
  return asc;
}
