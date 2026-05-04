/**
 * Validate that a URL is safe to point a browser at:
 * - http(s) only
 * - no loopback / RFC1918 / link-local / IPv6 ULA
 */
export function validateTargetUrl(raw) {
    let u;
    try { u = new URL(raw); } catch { return "Invalid URL"; }
    if (!/^https?:$/.test(u.protocol)) return "Only http(s) URLs are allowed";
    const host = u.hostname.toLowerCase();
    const blocked = [
        /^localhost$/, /^127\./, /^0\./, /^10\./,
        /^192\.168\./, /^169\.254\./,
        /^172\.(1[6-9]|2\d|3[01])\./,
        /^::1$/, /^fc00:/, /^fe80:/
    ];
    if (blocked.some(rx => rx.test(host))) return "Private / loopback hosts are not allowed";
    return null;
}
