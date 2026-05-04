import { test, skip } from "../helpers.js";

export default function buildSmoke({ snapshot, response }) {
    return [
        test("HTTP response status is < 400", async () => {
            if (!response) throw new Error("No response captured");
            if (response.status() >= 400) throw new Error(`status=${response.status()}`);
        }),
        test("Response is HTML content-type", async () => {
            if (!response) throw skip("No response object");
            const ct = (response.headers()["content-type"] || "").toLowerCase();
            if (!ct.includes("html")) throw new Error(`content-type=${ct}`);
        }),
        test("Document.readyState reaches 'complete'", async ({ page }) => {
            const rs = await page.evaluate(() => document.readyState);
            if (rs !== "complete") throw new Error(`readyState=${rs}`);
        }),
        test("<html>, <head>, <body> all exist", async ({ page }) => {
            const counts = await page.evaluate(() => ({
                html: document.documentElement ? 1 : 0,
                head: document.head ? 1 : 0,
                body: document.body ? 1 : 0
            }));
            if (counts.html + counts.head + counts.body !== 3) throw new Error("missing top-level element");
        }),
        test("Body has at least one child element", async () => {
            if (!snapshot.bodyChildren) throw new Error("body is empty");
        }),
        test("Page is reachable over http(s)", async () => {
            if (!/^https?:/i.test(snapshot.url)) throw new Error("non http(s) url");
        }),
        test("scrollHeight > 0 (page actually rendered something)", async ({ page }) => {
            const h = await page.evaluate(() => document.documentElement.scrollHeight);
            if (!h) throw new Error("scrollHeight=0");
        })
    ];
}
