import { test } from "../helpers.js";

export default function buildStability() {
    return [
        test("No JS exceptions during initial load", async ({ pageErrors }) => {
            if (pageErrors.length) throw new Error(`${pageErrors.length} page errors: ${pageErrors[0]}`);
        }),
        test("No console errors during initial load", async ({ consoleErrors }) => {
            if (consoleErrors.length) throw new Error(`${consoleErrors.length} console errors: ${consoleErrors[0]?.slice(0, 80)}`);
        }),
        test("No console errors after a small interaction (scroll to bottom)", async ({ page, consoleErrors }) => {
            const before = consoleErrors.length;
            await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
            await page.waitForTimeout(500);
            if (consoleErrors.length > before) throw new Error("new errors after scroll");
        }),
        test("No failed network requests for same-origin assets", async ({ failedRequests, snapshot }) => {
            const origin = new URL(snapshot.url).origin;
            const sameOriginFailures = failedRequests.filter(r => r.url.startsWith(origin));
            if (sameOriginFailures.length) {
                throw new Error(`${sameOriginFailures.length} failed: ${sameOriginFailures[0].url}`);
            }
        })
    ];
}
