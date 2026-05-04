import { test, skip, truncate } from "../helpers.js";

export default function buildContent({ snapshot }) {
    const checks = [
        test("Title is non-empty", async ({ page }) => {
            if (!(await page.title()).trim()) throw new Error("empty title");
        }),
        test("Title length is between 10 and 200 characters", async ({ page }) => {
            const t = (await page.title()).trim();
            if (t.length < 10) throw new Error(`too short: ${t.length}`);
            if (t.length > 200) throw new Error(`too long: ${t.length}`);
        }),
        test("Title does not contain placeholder words", async ({ page }) => {
            const t = (await page.title()).toLowerCase();
            if (/(undefined|null|nan|todo)/.test(t)) throw new Error(`title=${t}`);
        }),
        test("Page has at least one heading", async () => {
            if (!snapshot.headings.length) throw new Error("no headings");
        }),
        test("Page has exactly one <h1>", async () => {
            const h1 = snapshot.headings.filter(h => h.tag === "h1").length;
            if (h1 === 0) throw new Error("no h1");
            if (h1 > 1) throw new Error(`${h1} h1 elements`);
        })
    ];

    // Per-heading: text non-empty (cap 20)
    for (const h of snapshot.headings.slice(0, 20)) {
        const label = truncate(h.text, 30) || `#${h.idx}`;
        checks.push(
            test(`Heading <${h.tag}> [${label}] has text`, async () => {
                if (!h.text || !h.text.trim()) throw new Error("empty heading");
            })
        );
    }
    return checks;
}
