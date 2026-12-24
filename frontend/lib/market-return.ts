type Params = Record<string, string | string[] | undefined>;

export function marketQuery(params: Params) {
  const query = new URLSearchParams();
  const rules = {
    q: /^[^\x00-\x1f\x7f]{1,80}$/,
    saved: /^1$/,
    view: /^(all|hot|up|down)$/,
    sort: /^(newest|volume|rise|fall|high|low|name)$/,
    page: /^[1-9]\d{0,5}$/,
  };
  for (const [key, rule] of Object.entries(rules)) {
    const value = params[key];
    if (typeof value === "string" && rule.test(value)) query.set(key, value);
  }
  return query.size ? "?" + query.toString() : "";
}
