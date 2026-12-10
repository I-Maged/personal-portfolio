export const MAX_SEARCH_QUERY_LENGTH = 300;
export const SEARCH_RESULT_LIMIT = 5;

export type RawSearchQuery = string | string[] | undefined;

export function normalizeSearchQuery(raw: RawSearchQuery): string {
  return typeof raw === "string" ? raw.trim() : "";
}
