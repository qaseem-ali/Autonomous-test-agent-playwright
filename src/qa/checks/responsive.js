import { test } from "../helpers.js";

const VIEWPORTS = [
    { name: "mobile-375", width: 375, height: 667 },
    { name: "mobile-414", width: 414, height: 896 },
    { name: "tablet-768", width: 768, height: 1024 },
    { name: "tablet-1024", width: 1024, height: 1366 },
    { name: "desktop-1366", width: 1366, height: 768 },
    { name: "desktop-1920", width: 1920, height: 1080 }
];

export default function buildResponsive() {
    const checks = [];
    for (const vp of VIEWPORTS) {
        checks.push(test(`[${vp.name}] page does not horizontally overflow`, async (ctx) => {
            await ctx.page.setViewportSize({ width: vp.width, height: vp.height });
            ctx.currentViewport = vp.name;
            // brief paint settle
            await ctx.page.evaluate(() => new Promise(r => requestAnimationFrame(() => r())));
            const ok = await ctx.page.evaluate(
                (w) => document.documentElement.scrollWidth <= w + 1,
                vp.width
            );
            if (!ok) throw new Error("horizontal overflow");
        }));
        checks.push(test(`[${vp.name}] body still visible`, async (ctx) => {
            await ctx.page.locator("body").waitFor({ state: "visible", timeout: 2500 });
        }));
        checks.push(test(`[${vp.name}] title still non-empty`, async (ctx) => {
            const t = await ctx.page.title();
            if (!t.trim()) throw new Error("empty title");
        }));
    }
    return checks;
}
