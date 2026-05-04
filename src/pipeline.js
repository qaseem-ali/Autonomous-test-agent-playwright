/**
 * Top-level pipeline: crawl → plan → generate → execute (with healing).
 */
import { crawl } from "./agents/crawler.js";
import { plan as planTests } from "./agents/planner.js";
import { generate } from "./agents/generator.js";
import { execute } from "./agents/executor.js";

export async function runPipeline(url, sendWS) {
    const startedAt = new Date().toISOString();
    const world = await crawl(url, sendWS);
    try {
        const planEntries = planTests(world, sendWS);
        const { tests, counts } = generate(world, sendWS);
        const summary = await execute(tests, world, sendWS);

        return {
            ...summary,
            url,
            startedAt,
            finishedAt: new Date().toISOString(),
            plan: planEntries,
            generatedCounts: counts
        };
    } finally {
        try { await world.browser.close(); } catch { /* ignore */ }
    }
}
