import { test } from "../helpers.js";

export default function buildPerformance({ snapshot, timings }) {
    return [
        test("DOMContentLoaded under 5000ms", async () => {
            if (timings.domContentLoadedMs > 5000) throw new Error(`${timings.domContentLoadedMs}ms`);
        }),
        test("Full load under 10000ms", async () => {
            if (timings.loadEventMs > 10000) throw new Error(`${timings.loadEventMs}ms`);
        }),
        test("Page weight: fewer than 150 images", async () => {
            if (snapshot.totalImages > 150) throw new Error(`${snapshot.totalImages} images`);
        }),
        test("Page weight: fewer than 100 scripts", async () => {
            if (snapshot.totalScripts > 100) throw new Error(`${snapshot.totalScripts} scripts`);
        }),
        test("Page weight: fewer than 30 stylesheets", async () => {
            if (snapshot.totalStylesheets > 30) throw new Error(`${snapshot.totalStylesheets} stylesheets`);
        }),
        test("Total DOM nodes under 5000", async () => {
            if (snapshot.domNodeCount > 5000) throw new Error(`${snapshot.domNodeCount} DOM nodes`);
        })
    ];
}
