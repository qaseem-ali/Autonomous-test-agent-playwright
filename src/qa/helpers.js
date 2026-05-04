/**
 * Helpers used by every check module.
 */
export function skip(reason) {
    const e = new Error(reason);
    e.code = "SKIP";
    return e;
}

export function truncate(s, n = 40) {
    if (!s) return "";
    s = String(s).replace(/\s+/g, " ").trim();
    return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

export const test = (title, run) => ({ title, run });
