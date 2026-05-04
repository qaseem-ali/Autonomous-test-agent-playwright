import { test, skip, truncate } from "../helpers.js";

export default function buildMedia({ snapshot }) {
    const checks = [];
    if (!snapshot.images.length) {
        checks.push(test("Images present on page", async () => {
            throw skip("no <img> elements found");
        }));
        return checks;
    }
    const sample = snapshot.images.slice(0, 25);
    for (const img of sample) {
        const label = truncate(img.alt || img.src, 30) || `#${img.idx}`;
        checks.push(test(`Image [${label}] has src`, async () => {
            if (!img.src) throw new Error("empty src");
        }));
        checks.push(test(`Image [${label}] has alt or aria-hidden (WCAG 1.1.1)`, async () => {
            if (img.alt == null && !img.ariaHidden) throw new Error("no alt and not aria-hidden");
        }));
        checks.push(test(`Image [${label}] is not broken (naturalWidth > 0)`, async () => {
            if (!img.naturalWidth) throw new Error("naturalWidth=0");
        }));
    }
    return checks;
}
