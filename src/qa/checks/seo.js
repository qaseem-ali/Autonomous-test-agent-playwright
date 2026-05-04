import { test, skip } from "../helpers.js";

export default function buildSeo({ snapshot }) {
    return [
        test("<meta charset> is declared", async () => {
            if (!snapshot.hasCharsetMeta) throw new Error("missing charset");
        }),
        test("<meta viewport> is declared", async () => {
            if (!snapshot.hasViewportMeta) throw new Error("missing viewport meta");
        }),
        test("Page has <meta name='description'>", async () => {
            if (!snapshot.metaDescription) throw new Error("no description meta");
        }),
        test("Description meta length is between 50 and 200 chars", async () => {
            if (!snapshot.metaDescription) throw skip("no description");
            const len = snapshot.metaDescription.length;
            if (len < 50) throw new Error(`too short: ${len}`);
            if (len > 200) throw new Error(`too long: ${len}`);
        }),
        test("Page has Open Graph title", async () => {
            if (!snapshot.ogTitle) throw new Error("no og:title");
        }),
        test("Page has Open Graph description", async () => {
            if (!snapshot.ogDescription) throw skip("no og:description");
        }),
        test("Page has a canonical link", async () => {
            if (!snapshot.canonical) throw new Error("no canonical link");
        }),
        test("Page has a favicon", async () => {
            if (!snapshot.hasFavicon) throw new Error("no favicon");
        }),
        test("Robots meta does not block indexing", async () => {
            const r = (snapshot.robotsMeta || "").toLowerCase();
            if (r.includes("noindex")) throw new Error("noindex set");
        })
    ];
}
