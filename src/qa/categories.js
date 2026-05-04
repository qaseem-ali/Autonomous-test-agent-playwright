/**
 * QA categories and their coverage rationale.
 * Each category corresponds to a recognized QA dimension.
 */
export const CATEGORIES = {
    smoke: {
        label: "Smoke",
        icon: "🔥",
        description: "Basic reachability and DOM presence — verifies the app boots and renders a usable document.",
        standard: "Smoke / sanity testing"
    },
    content: {
        label: "Content Integrity",
        icon: "📝",
        description: "Title, meta, and heading text are present and meaningful.",
        standard: "Functional / content QA"
    },
    navigation: {
        label: "Navigation & Links",
        icon: "🔗",
        description: "Every link has a valid href, accessible name, and reachable scheme.",
        standard: "Functional + WCAG 2.4.4"
    },
    media: {
        label: "Media & Images",
        icon: "🖼️",
        description: "Images load, have alt text, and are not broken.",
        standard: "WCAG 1.1.1 (Non-text content)"
    },
    forms: {
        label: "Forms & Inputs",
        icon: "📋",
        description: "Inputs are labeled, typed, and identifiable.",
        standard: "WCAG 3.3.2 (Labels)"
    },
    accessibility: {
        label: "Accessibility (a11y)",
        icon: "♿",
        description: "Landmarks, language, and ARIA attributes follow WCAG 2.1 AA.",
        standard: "WCAG 2.1 AA"
    },
    seo: {
        label: "SEO & Metadata",
        icon: "🔍",
        description: "Page exposes the metadata search engines and social sharers expect.",
        standard: "SEO best practices"
    },
    performance: {
        label: "Performance",
        icon: "⚡",
        description: "Load time and resource counts stay inside reasonable budgets.",
        standard: "Web Vitals (informational)"
    },
    responsive: {
        label: "Responsive Design",
        icon: "📱",
        description: "Page adapts across mobile, tablet, and desktop viewports without horizontal overflow.",
        standard: "Cross-device QA"
    },
    stability: {
        label: "Stability",
        icon: "🛡️",
        description: "No JS exceptions or console errors during initial load and interaction.",
        standard: "Reliability QA"
    }
};

export const CATEGORY_ORDER = [
    "smoke",
    "content",
    "navigation",
    "media",
    "forms",
    "accessibility",
    "seo",
    "performance",
    "responsive",
    "stability"
];
