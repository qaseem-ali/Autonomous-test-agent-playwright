# 🤖 Autonomous QA Agent

A self-driving QA pipeline that crawls any public website and executes a real, methodology-grounded test suite — **no LLM API key required**. Watch every test case execute live in the browser dashboard.

```
┌──────────┐   ┌──────────┐   ┌────────────┐   ┌──────────┐
│ Crawler  │ ➜ │ Planner  │ ➜ │ Generator  │ ➜ │ Executor │  ⟲ Healer
└──────────┘   └──────────┘   └────────────┘   └──────────┘
   DOM +          QA test       Concrete test       Sequential
   timings        plan with     cases with IDs      run + retry on
   snapshot       coverage      and metadata        transient errors
```

---

## ✨ What it does

1. **Crawler** opens the target URL once with Playwright/Chromium and captures a structured DOM snapshot (headings, links, images, forms, landmarks, meta, timings, console errors, failed requests).
2. **Planner** reads the snapshot and builds a **QA test plan** grouped into 10 categories, each with a coverage description and the QA standard it maps to (WCAG, ISO/IEC 25010, SEO best practice, etc.).
3. **Generator** instantiates concrete `{title, run}` test cases for every category. Counts adapt to what was actually discovered on the page.
4. **Executor** runs every test sequentially with an 8 s per-test timeout and streams `test:start` / `test:result` events over WebSocket so the dashboard updates in real time.
5. **Healer** automatically retries any test whose error matches `timeout | navigation | net:: | ERR_` once. If the retry passes, the test is marked **healed** in the report.

---
## 📊 Live Dashboard Preview

![Dashboard](./1.png)

## 🔍 Sample Test Execution

![Execution](./2.png)

## 🧪 QA Coverage (10 categories)

| Icon | Category | Standard / Reference | What it checks |
|---|---|---|---|
| 🚦 | Smoke               | Basic reachability      | HTTP status, content-type, readyState, `<html>/<head>/<body>` present, scrollHeight |
| 📝 | Content Integrity   | Editorial QA            | Title length & quality, heading present, exactly one `<h1>`, every heading has text |
| 🔗 | Navigation / Links  | WCAG 2.4.4              | Every `<a>` has href, valid scheme, accessible text |
| 🖼️ | Media / Images      | WCAG 1.1.1              | Every `<img>` has src + alt (or `aria-hidden`), not broken |
| 📋 | Forms               | WCAG 3.3.2              | Every input has a label/placeholder, known type, `name`/`id` present |
| ♿ | Accessibility       | WCAG 3.1.1, 1.3.1, 2.4.6| `lang`, landmarks, heading hierarchy, link text, image alts |
| 🔍 | SEO                 | Search engine best practice | charset, viewport, description, OG tags, canonical, favicon, robots |
| ⚡ | Performance         | ISO/IEC 25010 §5        | DOMContentLoaded, load timing, asset and DOM-node budget |
| 📱 | Responsive          | RWD / WCAG 1.4.10       | 6 viewports × no horizontal overflow / body visible / title intact |
| 🛡️ | Stability           | Reliability QA          | No JS exceptions, console errors, post-scroll errors, failed network requests |

The Coverage panel in the dashboard shows each category live: pass count, fail count, skipped count, healed count, and a pass-rate bar.

---

## 📦 Project structure

```
.
├── src/
│   ├── server.js               # Express + WS bootstrap, REST endpoints
│   ├── pipeline.js             # Orchestrates crawler → planner → generator → executor
│   ├── agents/
│   │   ├── crawler.js          # Loads page, captures snapshot + timings + errors
│   │   ├── planner.js          # Builds the test plan from the snapshot
│   │   ├── generator.js        # Instantiates concrete test cases
│   │   └── executor.js         # Runs tests, streams events, retries via healer
│   ├── qa/
│   │   ├── categories.js       # Category metadata (icon, label, description, standard)
│   │   ├── helpers.js          # `test()` factory + `skip()` helper
│   │   └── checks/
│   │       ├── smoke.js
│   │       ├── content.js
│   │       ├── navigation.js
│   │       ├── media.js
│   │       ├── forms.js
│   │       ├── accessibility.js
│   │       ├── seo.js
│   │       ├── performance.js
│   │       ├── responsive.js
│   │       └── stability.js
│   └── utils/
│       └── urlGuard.js         # Blocks loopback / RFC1918 / non-http(s) URLs
├── dashboard/
│   ├── index.html              # Slim HTML shell
│   ├── favicon.svg             # Browser-tab logo
│   ├── css/dashboard.css       # All styling
│   └── js/dashboard.js         # Live dashboard wiring (WebSocket + DOM)
├── artifacts/
│   └── last-run.json           # Latest run report (downloadable)
└── package.json
```

---

## 🚀 Quick start

```bash
npm install
npm run install:browsers   # one-time: downloads Chromium
npm start
```

Open <http://localhost:3000/index.html>, paste any public URL, click **Run QA Suite**, and watch the four agents and the live test feed populate.

---

## 🔌 API

| Method | Path | Description |
|---|---|---|
| `GET`  | `/health`           | Liveness probe. |
| `GET`  | `/categories`       | Static metadata for the 10 QA categories. |
| `POST` | `/run-tests`        | Body `{ "url": "https://..." }`. Starts a single run. |
| `GET`  | `/download-report`  | Streams the JSON report of the last completed run. |
| `WS`   | `/logs`             | Live event stream. Types: `suite:start`, `test:start`, `test:heal`, `test:result`, `summary`, plus per-agent `status` / `log` / `code` / `error`. |

---

## 🛡️ Safety

`src/utils/urlGuard.js` blocks the agent from being pointed at:
- non-`http(s)` URLs
- `localhost`, `127.0.0.0/8`, `0.0.0.0/8`
- `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`
- IPv4 link-local (`169.254.0.0/16`)
- IPv6 loopback / link-local / ULA (`::1`, `fe80::`, `fc00::`)

Only one run is permitted at a time (`409 Conflict` otherwise). Every test runs with an 8 s timeout to bound execution.

---

## 📖 How tests are authored

Every check module under `src/qa/checks/` exports a builder:

```js
export default function buildSmoke({ snapshot, response, timings }) {
  return [
    test('Smoke: HTTP status < 400', async ({ response }) => {
      if (response && response.status() >= 400)
        throw new Error(`Got ${response.status()}`);
    }),
    // ...
  ];
}
```

A test passes by resolving, fails by throwing, and is skipped by throwing `skip('reason')` (an `Error` carrying `code:'SKIP'`). The test count is **adaptive** — a page with 30 links generates more navigation tests than a page with 3.

---

## 🧰 Tech

- **Node.js** ≥ 18, ESM
- **Playwright** (programmatic API, Chromium)
- **Express** + **ws** (WebSocket dashboard)
- Pure-JS dashboard (no framework)

---

## 📝 License

MIT
