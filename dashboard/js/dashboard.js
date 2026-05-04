// --- Helpers ---
const $ = (sel) => document.querySelector(sel);
const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

const AGENTS = [
    { key: 'crawler', name: 'Crawler', icon: '🕷️' },
    { key: 'planner', name: 'Planner', icon: '🧭' },
    { key: 'generator', name: 'Generator', icon: '⚙️' },
    { key: 'executor', name: 'Executor', icon: '🚀' }
];

// --- Render agent cards ---
const agentEls = {};
const agentsRoot = $('#agents');
for (const a of AGENTS) {
    const el = document.createElement('div');
    el.className = 'agent';
    el.innerHTML = `
    <div class="agent-head">
      <span class="agent-name">${a.icon} ${a.name}</span>
      <span class="agent-status">WAITING</span>
    </div>
    <div class="agent-body">
      <div class="agent-logs"></div>
      <pre class="agent-output"></pre>
    </div>`;
    agentsRoot.appendChild(el);
    agentEls[a.key] = {
        card: el,
        status: el.querySelector('.agent-status'),
        logs: el.querySelector('.agent-logs'),
        output: el.querySelector('.agent-output')
    };
}

function setAgentStatus(key, status) {
    const e = agentEls[key]; if (!e) return;
    e.card.classList.remove('active', 'done', 'error');
    if (status === 'RUNNING') e.card.classList.add('active');
    if (status === 'DONE') e.card.classList.add('done');
    if (status === 'ERROR') e.card.classList.add('error');
    e.status.className = 'agent-status ' + status;
    e.status.textContent = status;
}
function appendLog(key, message, isError) {
    const e = agentEls[key]; if (!e) return;
    const row = document.createElement('div');
    if (isError) row.className = 'err';
    row.textContent = '› ' + message;
    e.logs.appendChild(row);
    e.logs.scrollTop = e.logs.scrollHeight;
}
function setOutput(key, text) {
    const e = agentEls[key]; if (!e) return;
    e.output.textContent = text;
    e.output.classList.add('visible');
}

// --- Coverage cards (pre-rendered from /categories) ---
const coverageRoot = $('#coverage');
const coverageEls = {};

async function loadCoverage() {
    try {
        const res = await fetch('/categories');
        const { order, definitions } = await res.json();
        coverageRoot.innerHTML = '';
        for (const key of order) {
            const d = definitions[key];
            const card = document.createElement('div');
            card.className = 'card';
            card.innerHTML = `
        <div class="ico">${d.icon}</div>
        <div class="title">${escapeHtml(d.label)}</div>
        <div class="std">${escapeHtml(d.standard)}</div>
        <div class="desc">${escapeHtml(d.description)}</div>
        <div class="bar"><span></span></div>
        <div class="stats">
          <span>✅ <span class="v p">0</span></span>
          <span>❌ <span class="v f">0</span></span>
          <span>⏭ <span class="v s">0</span></span>
          <span>🩹 <span class="v h">0</span></span>
        </div>`;
            coverageRoot.appendChild(card);
            coverageEls[key] = {
                card,
                bar: card.querySelector('.bar > span'),
                p: card.querySelector('.p'),
                f: card.querySelector('.f'),
                s: card.querySelector('.s'),
                h: card.querySelector('.h')
            };
        }
    } catch (err) {
        console.error('coverage fetch failed', err);
    }
}
loadCoverage();

function bumpCoverage(category, status, healed) {
    const e = coverageEls[category]; if (!e) return;
    if (status === 'passed') e.p.textContent = +e.p.textContent + 1;
    if (status === 'failed') e.f.textContent = +e.f.textContent + 1;
    if (status === 'skipped') e.s.textContent = +e.s.textContent + 1;
    if (healed) e.h.textContent = +e.h.textContent + 1;
    const p = +e.p.textContent;
    const total = p + (+e.f.textContent) + (+e.s.textContent);
    if (total) {
        const pct = Math.round((p / total) * 100);
        e.bar.style.width = pct + '%';
        e.card.style.setProperty('--p', pct + '%');
    }
}

function resetCoverage() {
    for (const key of Object.keys(coverageEls)) {
        const e = coverageEls[key];
        e.p.textContent = '0'; e.f.textContent = '0'; e.s.textContent = '0'; e.h.textContent = '0';
        e.bar.style.width = '0';
    }
}

// --- Live feed ---
const liveFeed = $('#liveFeed');
const liveCounters = $('#liveCounters');
const progressFill = $('#progressFill');
const liveRows = new Map();

function onSuiteStart(d) {
    liveFeed.innerHTML = '';
    liveRows.clear();
    progressFill.style.width = '0%';
    liveCounters.textContent = `0 / ${d.total}`;
}
function onTestStart(d) {
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `
    <span class="id">#${d.id}</span>
    <span class="cat">${escapeHtml(d.category)}</span>
    <span class="tag RUN">RUN</span>
    <span class="ttl" title="${escapeHtml(d.title)}">${escapeHtml(d.title)}</span>
    <span class="dur">…</span>`;
    liveFeed.appendChild(row);
    liveRows.set(d.id, row);
    row.scrollIntoView({ block: 'nearest' });
}
function onTestHeal(d) {
    const row = liveRows.get(d.id);
    if (!row) return;
    const tag = row.querySelector('.tag');
    tag.className = 'tag HEAL'; tag.textContent = 'HEAL';
}
function onTestResult(d) {
    const row = liveRows.get(d.id);
    if (row) {
        const tag = row.querySelector('.tag');
        const dur = row.querySelector('.dur');
        const label = d.healed ? 'HEAL' :
            d.status === 'passed' ? 'PASS' :
                d.status === 'failed' ? 'FAIL' : 'SKIP';
        tag.className = 'tag ' + label;
        tag.textContent = label;
        dur.textContent = d.duration + 'ms';
        if (d.error) row.title = d.error;
    }
    bumpCoverage(d.category, d.status, d.healed);

    const p = d.progress;
    if (p) {
        progressFill.style.width = ((p.done / p.total) * 100).toFixed(1) + '%';
        liveCounters.textContent =
            `${p.done}/${p.total} • ✅ ${p.passed} • ❌ ${p.failed} • ⏭ ${p.skipped}` +
            (p.healed ? ` • 🩹 ${p.healed}` : '');
        $('#sTotal').textContent = p.total;
        $('#sPassed').textContent = p.passed;
        $('#sFailed').textContent = p.failed;
        $('#sSkipped').textContent = p.skipped;
        $('#sHealed').textContent = p.healed;
    }
}

// --- WS dispatcher ---
let ws = null;
function connectWS() {
    ws = new WebSocket(`ws://${location.host}/logs`);
    ws.onopen = () => { $('#wsDot').classList.add('on'); $('#wsText').textContent = 'Connected'; };
    ws.onclose = () => {
        $('#wsDot').classList.remove('on'); $('#wsText').textContent = 'Disconnected';
        setTimeout(connectWS, 2000);
    };
    ws.onmessage = (ev) => {
        let m; try { m = JSON.parse(ev.data); } catch { return; }
        handle(m);
    };
}
connectWS();

function handle(m) {
    if (m.type === 'suite:start') return onSuiteStart(m);
    if (m.type === 'test:start') return onTestStart(m);
    if (m.type === 'test:heal') return onTestHeal(m);
    if (m.type === 'test:result') return onTestResult(m);
    if (m.type === 'plan') return; // (handled in coverage already)
    if (m.type === 'summary') return onSummary(m.data);

    if (m.agent && m.type === 'status') setAgentStatus(m.agent, m.message);
    else if (m.agent && m.type === 'log') appendLog(m.agent, m.message);
    else if (m.agent && m.type === 'error') { appendLog(m.agent, m.message, true); setAgentStatus(m.agent, 'ERROR'); }
    else if (m.agent && m.type === 'code') setOutput(m.agent, m.message);
}

function onSummary(d) {
    $('#sTotal').textContent = d.total ?? 0;
    $('#sPassed').textContent = d.passed ?? 0;
    $('#sFailed').textContent = d.failed ?? 0;
    $('#sSkipped').textContent = d.skipped ?? 0;
    $('#sHealed').textContent = d.healed ?? 0;
    $('#downloadBtn').disabled = false;
}

// --- Run trigger ---
$('#runBtn').addEventListener('click', async () => {
    const url = $('#urlInput').value.trim();
    if (!url) { alert('Enter a URL'); return; }
    try { new URL(url); } catch { alert('Invalid URL'); return; }

    // reset
    for (const a of AGENTS) {
        setAgentStatus(a.key, 'WAITING');
        agentEls[a.key].logs.innerHTML = '';
        agentEls[a.key].output.classList.remove('visible');
        agentEls[a.key].output.textContent = '';
    }
    resetCoverage();
    liveFeed.innerHTML = '';
    liveRows.clear();
    progressFill.style.width = '0';
    liveCounters.textContent = 'Starting...';
    for (const id of ['sTotal', 'sPassed', 'sFailed', 'sSkipped', 'sHealed']) $('#' + id).textContent = '0';
    $('#downloadBtn').disabled = true;

    $('#runBtn').disabled = true;
    $('#runBtn').textContent = '⏳ Running...';
    try {
        const res = await fetch('/run-tests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url })
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            alert('Failed to start: ' + (err.error || res.status));
        }
    } catch (e) {
        alert('Network error: ' + e.message);
    } finally {
        setTimeout(() => {
            $('#runBtn').disabled = false;
            $('#runBtn').textContent = '▶ Run QA Suite';
        }, 1500);
    }
});

$('#downloadBtn').addEventListener('click', async () => {
    const res = await fetch('/download-report');
    if (!res.ok) { alert('No report available'); return; }
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'qa-report.json';
    a.click();
    URL.revokeObjectURL(a.href);
});
