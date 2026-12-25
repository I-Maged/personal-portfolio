export type PaginationItem = number | "ellipsis";

const VISIBLE_WINDOW = 5;

export function parseBlogPageParam(
  value: string | string[] | undefined,
): number {
  if (typeof value !== "string") {
    return 1;
  }

  const trimmed = value.trim();
  if (!/^[+-]?\d+$/.test(trimmed)) {
    return 1;
  }

  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : 1;
}

export function clampPage(page: number, pageCount: number): number {
  const maximum = Math.max(1, Math.trunc(pageCount));
  const wholePage = Number.isFinite(page) ? Math.trunc(page) : 1;
  return Math.min(Math.max(wholePage, 1), maximum);
}

export function getPageCount(total: number, pageSize: number): number {
  if (total <= 0 || pageSize <= 0) {
    return 0;
  }
  return Math.ceil(total / pageSize);
}

export function getPaginationItems(
  currentPage: number,
  pageCount: number,
): PaginationItem[] {
  if (pageCount <= 0) {
    return [];
  }

  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  const current = clampPage(currentPage, pageCount);
  const lastStart = pageCount - VISIBLE_WINDOW + 1;

  if (current <= 4) {
    return [
      ...Array.from({ length: VISIBLE_WINDOW }, (_, index) => index + 1),
      "ellipsis",
      pageCount,
    ];
  }

  if (current >= pageCount - 3) {
    return [
      1,
      "ellipsis",
      ...Array.from(
        { length: VISIBLE_WINDOW },
        (_, index) => lastStart + index,
      ),
    ];
  }

  return [
    1,
    "ellipsis",
    current - 1,
    current,
    current + 1,
    "ellipsis",
    pageCount,
  ];
}
