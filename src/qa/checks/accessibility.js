import { test, skip } from "../helpers.js";

export default function buildAccessibility({ snapshot }) {
    return [
        test("<html lang> attribute is present (WCAG 3.1.1)", async () => {
            if (!snapshot.lang) throw new Error("missing lang attribute");
        }),
        test("Page has a <main> or [role=main] landmark", async () => {
            if (!snapshot.hasMain) throw new Error("no main landmark");
        }),
        test("Heading hierarchy starts at <h1>", async () => {
            if (!snapshot.headings.length) throw skip("no headings");
            if (snapshot.headings[0].tag !== "h1") throw new Error(`first heading is ${snapshot.headings[0].tag}`);
        }),
        test("Heading hierarchy does not skip levels (e.g. h1 → h3)", async () => {
            if (snapshot.headings.length < 2) throw skip("not enough headings");
            let prev = parseInt(snapshot.headings[0].tag.slice(1), 10);
            for (let i = 1; i < snapshot.headings.length; i++) {
                const cur = parseInt(snapshot.headings[i].tag.slice(1), 10);
                if (cur > prev + 1) throw new Error(`jump h${prev} → h${cur}`);
                prev = cur;
            }
        }),
        test("All <a> tags have accessible text or aria-label (WCAG 2.4.4)", async () => {
            const offenders = snapshot.links.filter(l => !l.text || !l.text.trim()).length;
            if (offenders > 0) throw new Error(`${offenders} links without accessible text`);
        }),
        test("All <img> have alt or aria-hidden (WCAG 1.1.1)", async () => {
            const offenders = snapshot.images.filter(i => i.alt == null && !i.ariaHidden).length;
            if (offenders > 0) throw new Error(`${offenders} images without alt`);
        }),
        test("Page has at least one ARIA landmark", async () => {
            if (!snapshot.landmarks) throw new Error("no aria landmarks");
        })
    ];
}
