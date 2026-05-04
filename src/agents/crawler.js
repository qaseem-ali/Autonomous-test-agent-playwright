/**
 * Crawler agent — opens the URL once, captures a structured DOM snapshot,
 * page timings, console errors, and failed network requests.
 *
 * Runs once per execution, returns a "world" object consumed by all other agents.
 */
import { chromium } from "playwright";

export async function crawl(url, sendWS) {
    sendWS({ agent: "crawler", type: "status", message: "RUNNING" });
    sendWS({ agent: "crawler", type: "log", message: "Launching Chromium..." });

    const browser = await chromium.launch();
    const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        ignoreHTTPSErrors: true
    });
    const page = await context.newPage();

    const consoleErrors = [];
    const pageErrors = [];
    const failedRequests = [];

    page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("requestfailed", (req) => {
        failedRequests.push({ url: req.url(), failure: req.failure()?.errorText });
    });

    sendWS({ agent: "crawler", type: "log", message: `Navigating to ${url}` });
    const navStart = Date.now();
    let response = null;
    try {
        response = await page.goto(url, { waitUntil: "load", timeout: 30000 });
    } catch (e) {
        await browser.close();
        sendWS({ agent: "crawler", type: "error", message: `Navigation failed: ${e.message}` });
        throw e;
    }
    const navEnd = Date.now();

    sendWS({ agent: "crawler", type: "log", message: "Capturing DOM snapshot..." });

    const snapshot = await page.evaluate(() => {
        const text = (el) => (el?.innerText || el?.textContent || "").trim();
        const accName = (el) =>
            (el.getAttribute("aria-label") || el.getAttribute("title") || text(el) || "").trim();
        const meta = (sel) => document.querySelector(sel)?.getAttribute("content") || "";

        return {
            url: location.href,
            title: document.title,
            lang: document.documentElement.lang || "",
            bodyChildren: document.body ? document.body.children.length : 0,
            hasViewportMeta: !!document.querySelector('meta[name="viewport"]'),
            hasCharsetMeta: !!document.querySelector("meta[charset]"),
            hasFavicon: !!document.querySelector('link[rel~="icon"], link[rel="shortcut icon"]'),
            hasMain: !!document.querySelector('main, [role="main"]'),
            landmarks: !!document.querySelector('[role="banner"], [role="navigation"], [role="main"], [role="contentinfo"], main, nav, header, footer'),
            metaDescription: meta('meta[name="description"]'),
            ogTitle: meta('meta[property="og:title"]'),
            ogDescription: meta('meta[property="og:description"]'),
            canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") || "",
            robotsMeta: meta('meta[name="robots"]'),
            domNodeCount: document.getElementsByTagName("*").length,
            totalImages: document.querySelectorAll("img").length,
            totalScripts: document.querySelectorAll("script").length,
            totalStylesheets: document.querySelectorAll('link[rel="stylesheet"], style').length,
            headings: Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6"))
                .slice(0, 50)
                .map((h, i) => ({ idx: i, tag: h.tagName.toLowerCase(), text: text(h) })),
            links: Array.from(document.querySelectorAll("a"))
                .slice(0, 80)
                .map((a, i) => ({
                    idx: i,
                    href: a.getAttribute("href") || "",
                    text: accName(a)
                })),
            images: Array.from(document.querySelectorAll("img"))
                .slice(0, 40)
                .map((img, i) => ({
                    idx: i,
                    src: img.getAttribute("src") || "",
                    alt: img.getAttribute("alt"),
                    ariaHidden: img.getAttribute("aria-hidden") === "true",
                    naturalWidth: img.naturalWidth || 0
                })),
            buttons: Array.from(document.querySelectorAll('button, [role="button"], input[type="button"], input[type="submit"]'))
                .slice(0, 30)
                .map((b, i) => ({
                    idx: i,
                    name: accName(b),
                    disabled: !!b.disabled || b.getAttribute("aria-disabled") === "true"
                })),
            inputs: Array.from(document.querySelectorAll("input, textarea, select"))
                .slice(0, 30)
                .map((i, idx) => ({
                    idx,
                    type: (i.getAttribute("type") || i.tagName.toLowerCase()).toLowerCase(),
                    hasLabel:
                        !!i.getAttribute("aria-label") ||
                        !!i.getAttribute("placeholder") ||
                        (i.id && !!document.querySelector(`label[for="${i.id}"]`)),
                    name: i.getAttribute("name") || i.id || ""
                })),
            forms: document.querySelectorAll("form").length
        };
    });

    // Performance timings via the Navigation Timing API
    const timings = await page.evaluate(() => {
        const t = performance.getEntriesByType("navigation")[0];
        if (!t) return { domContentLoadedMs: 0, loadEventMs: 0 };
        return {
            domContentLoadedMs: Math.round(t.domContentLoadedEventEnd - t.startTime),
            loadEventMs: Math.round(t.loadEventEnd - t.startTime)
        };
    });

    sendWS({
        agent: "crawler",
        type: "log",
        message: `Captured: ${snapshot.headings.length} headings, ${snapshot.links.length} links, ${snapshot.images.length} images, ${snapshot.inputs.length} inputs (${navEnd - navStart}ms nav)`
    });

    sendWS({
        agent: "crawler",
        type: "code",
        message: [
            `URL:           ${snapshot.url}`,
            `Title:         ${snapshot.title}`,
            `Lang:          ${snapshot.lang || "(unset)"}`,
            `DOM nodes:     ${snapshot.domNodeCount}`,
            `Headings:      ${snapshot.headings.length}`,
            `Links:         ${snapshot.links.length}`,
            `Images:        ${snapshot.images.length}`,
            `Inputs:        ${snapshot.inputs.length}`,
            `Forms:         ${snapshot.forms}`,
            `Buttons:       ${snapshot.buttons.length}`,
            `DOMContentLoaded: ${timings.domContentLoadedMs}ms`,
            `Load event:    ${timings.loadEventMs}ms`
        ].join("\n")
    });

    sendWS({ agent: "crawler", type: "status", message: "DONE" });

    return {
        page,
        browser,
        response,
        snapshot,
        timings,
        consoleErrors,
        pageErrors,
        failedRequests
    };
}
