import { test, skip, truncate } from "../helpers.js";

export default function buildForms({ snapshot }) {
    const checks = [];
    if (!snapshot.inputs.length) {
        checks.push(test("Forms / inputs present", async () => {
            throw skip("no inputs / form fields found");
        }));
        return checks;
    }
    const known = [
        "text", "email", "password", "number", "tel", "url", "search", "date", "time",
        "datetime-local", "month", "week", "color", "checkbox", "radio", "file", "hidden",
        "range", "reset", "submit", "button", "textarea", "select"
    ];
    const sample = snapshot.inputs.slice(0, 20);
    for (const inp of sample) {
        const label = inp.name || `#${inp.idx}`;
        checks.push(test(`Input [${label}] has a label/placeholder/aria-label (WCAG 3.3.2)`, async () => {
            if (!inp.hasLabel) throw new Error("no label");
        }));
        checks.push(test(`Input [${label}] has a recognizable type`, async () => {
            if (!known.includes(inp.type)) throw skip(`unusual type=${inp.type}`);
        }));
        checks.push(test(`Input [${label}] has a name or id`, async () => {
            if (!inp.name) throw skip("no name/id");
        }));
    }
    return checks;
}
