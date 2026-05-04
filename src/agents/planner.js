/**
 * Planner agent — turns the crawler's snapshot into a QA test plan.
 * For each QA category it lists *what* will be covered and an estimated count.
 */
import { CATEGORIES, CATEGORY_ORDER } from "../qa/categories.js";

export function plan(world, sendWS) {
    sendWS({ agent: "planner", type: "status", message: "RUNNING" });
    sendWS({ agent: "planner", type: "log", message: "Building QA test plan..." });

    const { snapshot } = world;

    const planEntries = CATEGORY_ORDER.map((key) => {
        const c = CATEGORIES[key];
        let coverage = "";
        let estimated = 0;
        switch (key) {
            case "smoke":
                coverage = "HTTP status, content-type, readyState, top-level DOM, scrollHeight";
                estimated = 7; break;
            case "content":
                coverage = `Title, h1 uniqueness, ${Math.min(snapshot.headings.length, 20)} headings`;
                estimated = 5 + Math.min(snapshot.headings.length, 20); break;
            case "navigation":
                coverage = `${Math.min(snapshot.links.length, 25)} links × 3 checks (href, scheme, accessible text)`;
                estimated = 1 + Math.min(snapshot.links.length, 25) * 3; break;
            case "media":
                coverage = snapshot.images.length
                    ? `${Math.min(snapshot.images.length, 25)} images × 3 checks (src, alt, broken)`
                    : "no images detected";
                estimated = snapshot.images.length ? Math.min(snapshot.images.length, 25) * 3 : 1; break;
            case "forms":
                coverage = snapshot.inputs.length
                    ? `${Math.min(snapshot.inputs.length, 20)} inputs × 3 checks (label, type, name)`
                    : "no inputs detected";
                estimated = snapshot.inputs.length ? Math.min(snapshot.inputs.length, 20) * 3 : 1; break;
            case "accessibility":
                coverage = "lang, landmarks, heading hierarchy, link text, image alts";
                estimated = 7; break;
            case "seo":
                coverage = "charset, viewport, description, OG tags, canonical, favicon, robots";
                estimated = 9; break;
            case "performance":
                coverage = "DOMContentLoaded, load timing, asset counts, DOM node budget";
                estimated = 6; break;
            case "responsive":
                coverage = "6 viewports × 3 checks (overflow, body, title)";
                estimated = 18; break;
            case "stability":
                coverage = "console errors, page errors, post-scroll errors, network failures";
                estimated = 4; break;
        }
        return { key, label: c.label, icon: c.icon, description: c.description, standard: c.standard, coverage, estimated };
    });

    const summary = planEntries
        .map(p => `${p.icon} ${p.label} (${p.estimated} tests) — ${p.coverage}\n     standard: ${p.standard}`)
        .join("\n\n");

    sendWS({
        agent: "planner",
        type: "code",
        message: `# QA Test Plan\n\n${summary}\n\nTotal estimated: ~${planEntries.reduce((s, p) => s + p.estimated, 0)} tests`
    });
    sendWS({ type: "plan", entries: planEntries });
    sendWS({ agent: "planner", type: "status", message: "DONE" });

    return planEntries;
}
