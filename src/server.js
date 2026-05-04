import express from "express";
import http from "http";
import { WebSocketServer } from "ws";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import cors from "cors";

import { runPipeline } from "./pipeline.js";
import { validateTargetUrl } from "./utils/urlGuard.js";
import { CATEGORIES, CATEGORY_ORDER } from "./qa/categories.js";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const ARTIFACTS_DIR = path.join(ROOT, "artifacts");
const DASHBOARD_DIR = path.join(ROOT, "dashboard");
const REPORT_PATH = path.join(ARTIFACTS_DIR, "last-run.json");

const app = express();
app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "1mb" }));
app.use(express.static(DASHBOARD_DIR));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/logs" });

let clients = [];
wss.on("connection", (ws) => {
    clients.push(ws);
    ws.on("close", () => { clients = clients.filter(c => c !== ws); });
});

function sendWS(data) {
    for (const c of clients) if (c.readyState === 1) c.send(JSON.stringify(data));
}

let isRunning = false;

app.get("/health", (_req, res) => res.json({ ok: true }));

app.get("/categories", (_req, res) => {
    res.json({ order: CATEGORY_ORDER, definitions: CATEGORIES });
});

app.get("/download-report", (_req, res) => {
    if (!fs.existsSync(REPORT_PATH)) return res.status(404).json({ error: "No report available yet" });
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", 'attachment; filename="qa-report.json"');
    fs.createReadStream(REPORT_PATH).pipe(res);
});

app.post("/run-tests", async (req, res) => {
    const { url } = req.body || {};
    if (!url) return res.status(400).json({ error: "URL is required" });

    const err = validateTargetUrl(url);
    if (err) return res.status(400).json({ error: err });

    if (isRunning) return res.status(409).json({ error: "A test run is already in progress" });
    isRunning = true;
    res.json({ message: "Execution started" });

    try {
        fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });
        const summary = await runPipeline(url, sendWS);
        fs.writeFileSync(REPORT_PATH, JSON.stringify(summary, null, 2));
        sendWS({ type: "summary", data: summary });
    } catch (e) {
        console.error(e);
        sendWS({ agent: "executor", type: "error", message: e.message });
        sendWS({ type: "summary", data: { total: 0, passed: 0, failed: 0, skipped: 0, error: e.message } });
    } finally {
        isRunning = false;
    }
});

const PORT = Number(process.env.PORT) || 3000;
server.listen(PORT, () => {
    console.log(`Autonomous QA Agent running at http://localhost:${PORT}`);
    console.log(`Open the dashboard at http://localhost:${PORT}/index.html`);
});
