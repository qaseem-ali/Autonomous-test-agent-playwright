import { test, skip, truncate } from "../helpers.js";

export default function buildNavigation({ snapshot }) {
    const checks = [
        test("Page contains at least one link", async () => {
            if (!snapshot.links.length) throw new Error("no links");
        })
    ];

    // Cap per-link checks (keep total bounded)
    const sample = snapshot.links.slice(0, 25);
    for (const link of sample) {
        const label = truncate(link.text || link.href, 30) || `#${link.idx}`;

        checks.push(
            test(`Link [${label}] has non-empty href`, async () => {
                if (!link.href || !link.href.trim()) throw new Error("empty href");
            })
        );
        checks.push(
            test(`Link [${label}] href has a valid scheme`, async () => {
                if (!link.href) throw skip("empty href, covered elsewhere");
                const ok = /^(https?:|mailto:|tel:|#|\/|\.\.?\/)/.test(link.href) ||
                    /^javascript:/.test(link.href) ||
                    !/^[a-zA-Z]+:/.test(link.href);
                if (!ok) throw new Error(`weird href: ${link.href}`);
            })
        );
        checks.push(
            test(`Link [${label}] has accessible text (WCAG 2.4.4)`, async () => {
                if (!link.text || !link.text.trim()) throw new Error("no accessible text");
            })
        );
    }
    return checks;
}
