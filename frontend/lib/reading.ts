export type ReadingQuery = Record<string,string|string[]|undefined>;

export function pageQuery(page:ReadingQuery["page"]) {
  return typeof page === "string" && /^[1-9][0-9]{0,5}$/.test(page) && page !== "1" ? "?page="+page : "";
}
