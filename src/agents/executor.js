/**
 * Executor + Healer agent — runs each test sequentially.
 * On retryable failure (timeout / navigation / network), re-runs the test once.
 * Streams test:start / test:result events for the live dashboard feed.
 */

const RETRYABLE = /timeout|navigation|net::|ERR_|Target closed|disconnected/i;
const PER_TEST_TIMEOUT_MS = 8000;

function withTimeout(promise, ms, label) {
    return Promise.race([
        promise,
        new Promise((_, rej) => setTimeout(() => rej(new Error(`${label} exceeded ${ms}ms`)), ms))
    ]);
}

export async function execute(tests, world, sendWS) {
    sendWS({ agent: "executor", type: "status", message: "RUNNING" });
    sendWS({ agent: "executor", type: "log", message: `Executing ${tests.length} tests...` });

    const ctx = {
        page: world.page,
        browser: world.browser,
        snapshot: world.snapshot,
        response: world.response,
        timings: world.timings,
    };

    const summary = {
        total: tests.length,
        passed: 0, failed: 0, skipped: 0, healed: 0,
        byCategory: {},
        passedTests: [], failedTests: [], skippedTests: [], healedTests: []
    };

    sendWS({ type: "suite:start", total: tests.length });

    for (const t of tests) {
        const start = Date.now();
        sendWS({ type: "test:start", id: t.id, title: t.title, category: t.category });

        let status = "passed";
        let error = null;
        let healed = false;

        try {
            await withTimeout(t.run(ctx), PER_TEST_TIMEOUT_MS, "test");
        } catch (e1) {
            if (e1.code === "SKIP") {
                status = "skipped";
                error = e1.message;
            } else if (RETRYABLE.test(e1.message)) {
                // healer: single retry for transient errors
                sendWS({ type: "test:heal", id: t.id, message: `Healing transient: ${e1.message.slice(0, 80)}` });
                try {
                    await withTimeout(t.run(ctx), PER_TEST_TIMEOUT_MS, "retry");
                    status = "passed";
                    healed = true;
                } catch (e2) {
                    status = "failed";
                    error = e2.message;
                }
            } else {
                status = "failed";
                error = e1.message;
            }
        }

        const duration = Date.now() - start;
        summary.byCategory[t.category] ??= { passed: 0, failed: 0, skipped: 0, healed: 0 };
        if (status === "passed") {
            summary.passed++;
            summary.passedTests.push(t.title);
            summary.byCategory[t.category].passed++;
            if (healed) {
                summary.healed++;
                summary.healedTests.push(t.title);
                summary.byCategory[t.category].healed++;
            }
        } else if (status === "failed") {
            summary.failed++;
            summary.failedTests.push({ title: t.title, category: t.category, error });
            summary.byCategory[t.category].failed++;
        } else {
            summary.skipped++;
            summary.skippedTests.push({ title: t.title, category: t.category, reason: error });
            summary.byCategory[t.category].skipped++;
        }

        sendWS({
            type: "test:result",
            id: t.id,
            title: t.title,
            category: t.category,
            status,
            healed,
            duration,
            error,
            progress: {
                done: summary.passed + summary.failed + summary.skipped,
                total: summary.total,
                passed: summary.passed,
                failed: summary.failed,
                skipped: summary.skipped,
                healed: summary.healed
            }
        });
    }

    sendWS({ agent: "executor", type: "status", message: "DONE" });
    return summary;
}
