import { PAGE_SIZE } from "./constants";

export function parsePage(value) {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = Number.parseInt(raw ?? "1", 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
}

export function paginate(items, page, pageSize = PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(1, page), totalPages);
  const start = (current - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    info: {
      page: current,
      totalPages,
      hasPrev: current > 1,
      hasNext: current < totalPages
    }
  };
}

export function pageHref(basePath, page) {
  return page <= 1 ? basePath : `${basePath}?page=${page}`;
}
