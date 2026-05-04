/**
 * Generator agent — instantiates concrete test cases from the plan.
 * Each test gets a globally unique id and category metadata.
 */
import { CATEGORY_ORDER, CATEGORIES } from "../qa/categories.js";

import buildSmoke from "../qa/checks/smoke.js";
import buildContent from "../qa/checks/content.js";
import buildNavigation from "../qa/checks/navigation.js";
import buildMedia from "../qa/checks/media.js";
import buildForms from "../qa/checks/forms.js";
import buildAccessibility from "../qa/checks/accessibility.js";
import buildSeo from "../qa/checks/seo.js";
import buildPerformance from "../qa/checks/performance.js";
import buildResponsive from "../qa/checks/responsive.js";
import buildStability from "../qa/checks/stability.js";

const BUILDERS = {
    smoke: buildSmoke,
    content: buildContent,
    navigation: buildNavigation,
    media: buildMedia,
    forms: buildForms,
    accessibility: buildAccessibility,
    seo: buildSeo,
    performance: buildPerformance,
    responsive: buildResponsive,
    stability: buildStability
};

export function generate(world, sendWS) {
    sendWS({ agent: "generator", type: "status", message: "RUNNING" });

    const tests = [];
    const counts = {};
    let id = 1;

    for (const key of CATEGORY_ORDER) {
        const built = BUILDERS[key](world) || [];
        counts[key] = built.length;
        for (const t of built) {
            tests.push({
                id: id++,
                category: key,
                categoryLabel: CATEGORIES[key].label,
                title: t.title,
                run: t.run
            });
        }
    }

    const breakdown = CATEGORY_ORDER
        .map(k => `  ${CATEGORIES[k].icon} ${CATEGORIES[k].label.padEnd(20)} ${counts[k]} tests`)
        .join("\n");

    sendWS({
        agent: "generator",
        type: "code",
        message: `Generated ${tests.length} test cases:\n\n${breakdown}`
    });
    sendWS({ agent: "generator", type: "status", message: "DONE" });

    return { tests, counts };
}
