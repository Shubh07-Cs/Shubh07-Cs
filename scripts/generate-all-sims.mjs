#!/usr/bin/env node
/**
 * Auto-generates ALL 6 universal live README SVG simulations (light + dark = 12 SVGs)
 * directly from your real GitHub repositories pushed most recently.
 * Zero external npm packages required — uses Node 20 built-ins only.
 *
 * Usage:
 *   GH_USER=Shubh07-Cs node scripts/generate-all-sims.mjs
 */

import fs from 'node:fs';
import path from 'node:path';

const GH_USER = (process.env.GH_USER || 'Shubh07-Cs').replace(/^@/, '');
const GH_TOKEN = process.env.GITHUB_TOKEN || '';
const ASSETS_DIR = path.resolve(process.cwd(), 'assets');
const DATA_PATH = path.join(ASSETS_DIR, 'live-repos.json');
const OFFLINE = process.argv.includes('--offline');

const MONO = "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace";
const SANS = "'Bricolage Grotesque', 'DM Sans', system-ui, -apple-system, sans-serif";

const LANG_COLORS = {
  TypeScript: '#3B82F6',
  JavaScript: '#F59E0B',
  Python: '#10B981',
  Kotlin: '#A855F7',
  HTML: '#EF4444',
  Java: '#F97316',
};

const langColor = (lang) => LANG_COLORS[lang] || '#D9381E';
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
const clip = (s, max) => (s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s);
const ago = (timestamp) => {
  const pushedAt = Date.parse(timestamp);
  if (!Number.isFinite(pushedAt)) return 'DATE UNKNOWN';
  const minutes = Math.floor(Math.max(0, Date.now() - pushedAt) / 60000);
  if (minutes < 1) return 'JUST NOW';
  if (minutes < 60) return `${minutes}m AGO`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h AGO`;
  const days = Math.floor(hours / 24);
  return days === 1 ? '1d AGO' : `${days}d AGO`;
};

function shortLabel(name) {
  const map = {
    'Hospital-Information-Management-System': 'HIMS',
    LiveColaborativeEditor: 'LiveColab',
    'Everyday-Ally': 'EverydayAlly',
  };
  return map[name] || clip(name, 13);
}

async function fetchLiveRepos() {
  if (OFFLINE && fs.existsSync(DATA_PATH)) {
    const saved = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
    if (Array.isArray(saved.repos) && saved.repos.length > 0) return saved.repos.slice(0, 8);
  }
  const headers = { 'User-Agent': 'live-readme-sims', Accept: 'application/vnd.github+json' };
  if (GH_TOKEN) headers.Authorization = 'Bearer ' + GH_TOKEN;
  const res = await fetch(`https://api.github.com/users/${encodeURIComponent(GH_USER)}/repos?sort=pushed&per_page=20`, { headers });
  if (!res.ok) throw new Error(`GitHub API failed: ${res.status}`);
  const raw = await res.json();
  const filtered = raw
    .filter((r) => !r.fork && r.name.toLowerCase() !== GH_USER.toLowerCase())
    .slice(0, 8)
    .map((r) => ({
      id: r.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12),
      label: shortLabel(r.name),
      fullName: r.name,
      language: r.language || 'TypeScript',
      pushedAt: r.pushed_at,
      pushedDate: (r.pushed_at || '').slice(0, 10),
      daysAgo: Math.max(0, Math.floor((Date.now() - Date.parse(r.pushed_at || Date.now())) / 86400000)),
      sizeKb: r.size || 120,
      url: r.html_url,
      summary: clip(r.description || 'Active repository', 90),
    }));
  if (filtered.length === 0) throw new Error('No public repositories found for ' + GH_USER);
  return filtered;
}

const slotOrder = (repos) => [...repos].sort((a, b) => a.fullName.localeCompare(b.fullName));

function transitSvg(repos, theme) {
  const dark = theme === 'dark';
  const bg = dark ? '#0B0F14' : '#F6F3EC';
  const panel = dark ? '#121821' : '#FFFFFF';
  const border = dark ? '#253041' : '#DDD7C9';
  const ink = dark ? '#F1F5F9' : '#181816';
  const muted = dark ? '#94A3B8' : '#66635B';
  const active = repos[0];
  const slot = slotOrder(repos);
  const pts = [
    { x: 118, y: 122, dy: -20 }, { x: 158, y: 266, dy: 24 },
    { x: 298, y: 266, dy: 24 },  { x: 240, y: 186, dy: -22 },
    { x: 454, y: 266, dy: 24 },  { x: 454, y: 122, dy: -20 },
    { x: 560, y: 186, dy: 26 },  { x: 560, y: 112, dy: -18 },
  ];
  const ai = Math.max(0, slot.findIndex((r) => r.id === active.id));
  const ap = pts[ai];
  const rows = repos.slice(0, 4).map((r, i) => {
    const ry = 138 + i * 38;
    const top = i === 0;
    return `<rect x="690" y="${ry - 18}" width="212" height="30" rx="5" fill="${top ? (dark ? '#1E293B' : '#FEF2F0') : 'none'}" stroke="${top ? '#D9381E' : border}" stroke-width="${top ? '1.2' : '0.8'}"/>
      <circle cx="705" cy="${ry - 3}" r="4.5" fill="${langColor(r.language)}"/>
      <text x="717" y="${ry + 1}" font-family="${MONO}" font-size="11" font-weight="${top ? '700' : '500'}" fill="${ink}">${esc(clip(r.label, 12))}</text>
      <text x="892" y="${ry + 1}" text-anchor="end" font-family="${MONO}" font-size="9.5" font-weight="${top ? '700' : '500'}" fill="${top ? '#D9381E' : muted}">${esc(ago(r.pushedAt))}</text>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 360" width="960" height="360">
  <rect width="960" height="360" fill="${bg}"/>
  <rect x="18" y="18" width="924" height="324" rx="10" fill="none" stroke="${border}" stroke-width="1"/>
  <text x="42" y="48" font-family="${MONO}" font-size="10.5" letter-spacing="1.4" font-weight="600" fill="${muted}">UNIVERSAL TRANSIT MAP · @${esc(GH_USER)}</text>
  <text x="918" y="48" text-anchor="end" font-family="${MONO}" font-size="10.5" font-weight="700" fill="#D9381E">LATEST PUSH: ${esc(clip(active.label, 14).toUpperCase())} · ${esc(ago(active.pushedAt))}</text>
  <line x1="42" y1="62" x2="918" y2="62" stroke="${border}" stroke-width="1"/>
  <rect x="42" y="78" width="608" height="224" rx="8" fill="${panel}" stroke="${border}" stroke-width="1"/>
  <path d="M 72 122 L 454 122 L 560 112" fill="none" stroke="#2563EB" stroke-width="6" stroke-linecap="round"/>
  <path d="M 92 266 L 548 266 L 598 232" fill="none" stroke="#D97706" stroke-width="6" stroke-linecap="round"/>
  <path d="M 140 186 L 560 186" fill="none" stroke="#059669" stroke-width="6" stroke-linecap="round"/>
  <path d="M 356 122 L 356 266" fill="none" stroke="${dark ? '#475569' : '#181816'}" stroke-width="4" opacity="0.5"/>
  <circle r="5" fill="#FFFFFF" stroke="#2563EB" stroke-width="2.5"><animateMotion dur="5.5s" repeatCount="indefinite" path="M 72 122 L 454 122 L 560 112"/></circle>
  <circle r="5" fill="#FFFFFF" stroke="#D97706" stroke-width="2.5"><animateMotion dur="6.8s" repeatCount="indefinite" path="M 598 232 L 548 266 L 92 266"/></circle>
  <circle r="4.5" fill="#FFFFFF" stroke="#059669" stroke-width="2.5"><animateMotion dur="4.9s" repeatCount="indefinite" path="M 140 186 L 560 186"/></circle>
  <line x1="356" y1="186" x2="${ap.x}" y2="${ap.y}" stroke="#D9381E" stroke-width="2.2" stroke-dasharray="5 5"><animate attributeName="stroke-dashoffset" from="20" to="0" dur="1.1s" repeatCount="indefinite"/></line>
  <circle cx="356" cy="186" r="14" fill="${panel}" stroke="${ink}" stroke-width="3.5"/><circle cx="356" cy="186" r="5" fill="#D9381E"/>
  <text x="356" y="164" text-anchor="middle" font-family="${SANS}" font-size="11" font-weight="700" fill="${ink}">CORE HUB</text>
  <circle cx="${ap.x}" cy="${ap.y}" r="11" fill="none" stroke="#D9381E" stroke-width="2"><animate attributeName="r" values="9;24;9" dur="2.1s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.95;0;0.95" dur="2.1s" repeatCount="indefinite"/></circle>
  ${slot.map((r, i) => {
    const p = pts[i]; if (!p) return '';
    const act = r.id === active.id;
    return `<circle cx="${p.x}" cy="${p.y}" r="${act ? 8.5 : 6.5}" fill="${act ? '#D9381E' : panel}" stroke="${act ? '#FFFFFF' : langColor(r.language)}" stroke-width="${act ? 2.5 : 3}"/>
      <text x="${p.x}" y="${p.y + p.dy}" text-anchor="middle" font-family="${MONO}" font-size="${act ? 10.5 : 9.5}" font-weight="${act ? '700' : '600'}" fill="${act ? '#D9381E' : ink}">${esc(clip(r.label, 12))}</text>`;
  }).join('')}
  <rect x="672" y="78" width="246" height="224" rx="8" fill="${panel}" stroke="${border}" stroke-width="1"/>
  <text x="690" y="102" font-family="${MONO}" font-size="10" letter-spacing="1.2" font-weight="700" fill="${muted}">LIVE PUSH ARRIVALS</text>
  <line x1="690" y1="111" x2="900" y2="111" stroke="${border}" stroke-width="0.8"/>${rows}
  <text x="690" y="286" font-family="${MONO}" font-size="9" fill="${muted}">AUTO-SYNCED · ${repos.length} REPOS TRACKED</text>
</svg>`;
}

function gravitySvg(repos, theme) {
  const dark = theme === 'dark';
  const bg = dark ? '#080C12' : '#F5F6FA';
  const panel = dark ? '#0F1622' : '#FFFFFF';
  const border = dark ? '#1E293B' : '#D9DFE8';
  const ink = dark ? '#F1F5F9' : '#14171F';
  const muted = dark ? '#94A3B8' : '#5E6573';
  const active = repos[0];
  const cx = 316, cy = 192;
  const orbits = [
    { rx: 86, ry: 48, angle: -24 }, { rx: 146, ry: 78, angle: 34 },
    { rx: 146, ry: 78, angle: 205 }, { rx: 204, ry: 108, angle: -18 },
    { rx: 204, ry: 108, angle: 76 }, { rx: 204, ry: 108, angle: 148 },
    { rx: 242, ry: 124, angle: 244 }, { rx: 242, ry: 124, angle: 324 },
  ];
  const nodes = repos.slice(0, 8).map((r, i) => {
    const o = orbits[i]; const rad = (o.angle * Math.PI) / 180;
    const px = cx + Math.cos(rad) * o.rx; const py = cy + Math.sin(rad) * o.ry;
    const hot = i === 0; const col = langColor(r.language);
    const radPx = hot ? 10 : Math.max(5.5, Math.min(8.5, 4.5 + Math.log10((r.sizeKb || 100) + 10) * 0.9));
    return `${hot ? `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="15" fill="none" stroke="${col}" stroke-width="1.8"><animate attributeName="r" values="12;27;12" dur="2.2s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.95;0;0.95" dur="2.2s" repeatCount="indefinite"/></circle>` : ''}
      <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${radPx.toFixed(1)}" fill="${col}" stroke="${hot ? '#FFFFFF' : bg}" stroke-width="${hot ? '2.2' : '1.5'}"/>
      <text x="${px.toFixed(1)}" y="${(py + radPx + 12).toFixed(1)}" text-anchor="middle" font-family="${MONO}" font-size="${hot ? '10' : '8.8'}" font-weight="${hot ? '700' : '500'}" fill="${hot ? ink : muted}">${esc(clip(r.label, 14))}</text>`;
  }).join('');
  const tele = repos.slice(0, 4).map((r, i) => {
    const y = 148 + i * 34; const rl = i === 0 ? 'RING 1' : i < 3 ? 'RING 2' : 'RING 3';
    return `<circle cx="640" cy="${y - 4}" r="4.5" fill="${langColor(r.language)}"/>
      <text x="652" y="${y}" font-family="${MONO}" font-size="11" font-weight="${i === 0 ? '700' : '500'}" fill="${ink}">${esc(clip(r.label, 12))}</text>
      <text x="896" y="${y}" text-anchor="end" font-family="${MONO}" font-size="9.5" fill="${i === 0 ? '#F59E0B' : muted}">${rl} · ${esc(ago(r.pushedAt))}</text>
      <line x1="636" y1="${y + 11}" x2="896" y2="${y + 11}" stroke="${border}" stroke-width="0.6"/>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 360" width="960" height="360">
  <rect width="960" height="360" fill="${bg}"/>
  <rect x="18" y="18" width="924" height="324" rx="10" fill="none" stroke="${border}" stroke-width="1"/>
  <text x="42" y="48" font-family="${MONO}" font-size="10.5" letter-spacing="1.4" font-weight="600" fill="${muted}">ORBITAL GRAVITY WELL · @${esc(GH_USER)}</text>
  <text x="918" y="48" text-anchor="end" font-family="${MONO}" font-size="10.5" font-weight="700" fill="#F59E0B">INNER RING: ${esc(clip(active.label, 14).toUpperCase())} (${esc(ago(active.pushedAt))})</text>
  <line x1="42" y1="62" x2="918" y2="62" stroke="${border}" stroke-width="1"/>
  <ellipse cx="${cx}" cy="${cy}" rx="242" ry="124" fill="none" stroke="${border}" stroke-width="1" stroke-dasharray="4 6"/>
  <ellipse cx="${cx}" cy="${cy}" rx="204" ry="108" fill="none" stroke="${border}" stroke-width="1" stroke-dasharray="4 5"/>
  <ellipse cx="${cx}" cy="${cy}" rx="146" ry="78" fill="none" stroke="${dark ? '#334155' : '#CBD5E1'}" stroke-width="1.2"/>
  <ellipse cx="${cx}" cy="${cy}" rx="86" ry="48" fill="none" stroke="#F59E0B" stroke-width="1.6" stroke-dasharray="6 4"><animate attributeName="stroke-dashoffset" from="40" to="0" dur="3.5s" repeatCount="indefinite"/></ellipse>
  <circle r="3" fill="#F59E0B"><animateMotion dur="7s" repeatCount="indefinite" path="M ${cx - 86} ${cy} a 86,48 0 1,0 172,0 a 86,48 0 1,0 -172,0"/></circle>
  <circle cx="${cx}" cy="${cy}" r="22" fill="${dark ? '#111827' : '#18181B'}" stroke="#F59E0B" stroke-width="2"/>
  <text x="${cx}" y="${cy + 3.5}" text-anchor="middle" font-family="${MONO}" font-size="8.5" font-weight="700" fill="#FFFFFF">CORE</text>${nodes}
  <rect x="616" y="84" width="302" height="232" rx="8" fill="${panel}" stroke="${border}" stroke-width="1"/>
  <text x="636" y="109" font-family="${MONO}" font-size="10" letter-spacing="1.2" font-weight="700" fill="${muted}">GRAVITY WELL TELEMETRY</text>${tele}
  <text x="636" y="299" font-family="${MONO}" font-size="9" fill="${muted}">SIZE = CODEBASE · RADIUS = RECENCY</text>
</svg>`;
}

function circuitSvg(repos, theme) {
  const dark = theme === 'dark';
  const bg = dark ? '#07100E' : '#F3F6F4';
  const panel = dark ? '#0D1C18' : '#FFFFFF';
  const border = dark ? '#1E3A33' : '#C9D8D2';
  const ink = dark ? '#ECFDF5' : '#111D19';
  const muted = dark ? '#7FA69A' : '#4E6B62';
  const active = repos[0];
  const slot = slotOrder(repos);
  const coords = [
    { x: 52, y: 80, side: 'left', ty: 104, cy: 152 }, { x: 726, y: 80, side: 'right', ty: 104, cy: 152 },
    { x: 52, y: 142, side: 'left', ty: 166, cy: 170 }, { x: 726, y: 142, side: 'right', ty: 166, cy: 170 },
    { x: 52, y: 204, side: 'left', ty: 228, cy: 192 }, { x: 726, y: 204, side: 'right', ty: 228, cy: 192 },
    { x: 52, y: 266, side: 'left', ty: 290, cy: 212 }, { x: 726, y: 266, side: 'right', ty: 290, cy: 212 },
  ];
  const body = slot.map((r, i) => {
    const c = coords[i]; if (!c) return '';
    const hot = r.id === active.id;
    const d = c.side === 'left'
      ? `M ${c.x + 182} ${c.ty} L 312 ${c.ty} L 312 ${c.cy} L 386 ${c.cy}`
      : `M ${c.x} ${c.ty} L 648 ${c.ty} L 648 ${c.cy} L 574 ${c.cy}`;
    return `<path d="${d}" fill="none" stroke="${hot ? '#10B981' : (dark ? '#21453C' : '#B7CBC3')}" stroke-width="${hot ? 3 : 1.6}" stroke-linejoin="round"/>
      <circle r="${hot ? 4.5 : 2.6}" fill="${hot ? '#10B981' : langColor(r.language)}"><animateMotion dur="${hot ? '1.8s' : (4.5 + i * 0.6) + 's'}" repeatCount="indefinite" path="${d}"/></circle>
      <rect x="${c.x}" y="${c.y}" width="182" height="48" rx="6" fill="${hot ? (dark ? '#112E26' : '#ECFDF5') : panel}" stroke="${hot ? '#10B981' : border}" stroke-width="${hot ? 2 : 1}"/>
      <circle cx="${c.x + 16}" cy="${c.y + 18}" r="4.5" fill="${hot ? '#10B981' : langColor(r.language)}"/>
      <text x="${c.x + 28}" y="${c.y + 22}" font-family="${MONO}" font-size="11" font-weight="700" fill="${ink}">${esc(clip(r.label, 14))}</text>
      <text x="${c.x + 28}" y="${c.y + 37}" font-family="${MONO}" font-size="9" fill="${hot ? '#10B981' : muted}">${esc(r.language)} · ${esc(ago(r.pushedAt))}</text>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 360" width="960" height="360">
  <rect width="960" height="360" fill="${bg}"/>
  <rect x="18" y="18" width="924" height="324" rx="10" fill="none" stroke="${border}" stroke-width="1"/>
  <text x="42" y="48" font-family="${MONO}" font-size="10.5" letter-spacing="1.4" font-weight="600" fill="${muted}">PCB REPOSITORY BUS · @${esc(GH_USER)}</text>
  <text x="918" y="48" text-anchor="end" font-family="${MONO}" font-size="10.5" font-weight="700" fill="#10B981">HOT TRACE: ${esc(clip(active.label, 14).toUpperCase())} · ${esc(ago(active.pushedAt))}</text>
  <line x1="42" y1="62" x2="918" y2="62" stroke="${border}" stroke-width="1"/>${body}
  <rect x="386" y="132" width="188" height="100" rx="10" fill="${dark ? '#0B231D' : '#10241E'}" stroke="#10B981" stroke-width="2.2"/>
  <text x="480" y="169" text-anchor="middle" font-family="${MONO}" font-size="9.5" letter-spacing="1.4" fill="#6EE7B7">PROFILE CORE</text>
  <text x="480" y="191" text-anchor="middle" font-family="${SANS}" font-size="16" font-weight="700" fill="#FFFFFF">@${esc(GH_USER)}</text>
  <text x="480" y="210" text-anchor="middle" font-family="${MONO}" font-size="9" fill="#94A3B8">${repos.length} CHIPS · AUTO-SYNC</text>
</svg>`;
}

function radarSvg(repos, theme) {
  const dark = theme === 'dark';
  const bg = dark ? '#06110D' : '#F2F7F4';
  const panel = dark ? '#0A1A14' : '#FFFFFF';
  const border = dark ? '#1A3B2E' : '#C6D9CF';
  const ink = dark ? '#E8FDF1' : '#0E1F18';
  const muted = dark ? '#6EA38B' : '#4C6E5F';
  const ph = dark ? '#22C55E' : '#15803D';
  const active = repos[0];
  const cx = 248, cy = 194;
  const angles = [-35, 32, 118, 210, 295, 76, 166, 254];
  const blips = repos.slice(0, 8).map((r, i) => {
    const a = (angles[i] * Math.PI) / 180;
    const dist = i === 0 ? 34 : Math.min(116, 56 + i * 10);
    const bx = cx + Math.cos(a) * dist; const by = cy + Math.sin(a) * dist;
    const hot = i === 0; const col = hot ? '#D9381E' : ph;
    const left = Math.cos(a) < -0.15;
    const lx = hot ? bx : bx + (left ? -8 : 8);
    const ly = hot ? by - 11 : by + 3;
    const anchor = hot ? 'middle' : left ? 'end' : 'start';
    return `${hot ? `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="10" fill="none" stroke="${col}" stroke-width="1.5"><animate attributeName="r" values="6;20;6" dur="1.8s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.95;0;0.95" dur="1.8s" repeatCount="indefinite"/></circle>` : ''}
      <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${hot ? 5 : 3.5}" fill="${col}"/>
      <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" font-family="${MONO}" font-size="${hot ? 9.5 : 8.5}" font-weight="${hot ? '700' : '500'}" fill="${hot ? col : ink}">${esc(clip(r.label, 12))}</text>`;
  }).join('');
  const logs = repos.slice(0, 5).map((r, i) => {
    const y = 148 + i * 31; const hot = i === 0;
    return `<rect x="462" y="${y - 16}" width="436" height="26" rx="4" fill="${hot ? (dark ? '#1B1814' : '#FEF2F0') : 'none'}" stroke="${hot ? '#D9381E' : border}" stroke-width="${hot ? '1.1' : '0.6'}"/>
      <circle cx="477" cy="${y - 3}" r="3.5" fill="${hot ? '#D9381E' : ph}"/>
      <text x="489" y="${y + 1}" font-family="${MONO}" font-size="10.5" font-weight="${hot ? '700' : '500'}" fill="${ink}">${esc(clip(r.label, 14))}</text>
      <text x="642" y="${y + 1}" font-family="${MONO}" font-size="9.5" fill="${muted}">${esc(r.language)}</text>
      <text x="774" y="${y + 1}" font-family="${MONO}" font-size="9.5" fill="${muted}">${esc(ago(r.pushedAt))}</text>
      <text x="886" y="${y + 1}" text-anchor="end" font-family="${MONO}" font-size="9.5" font-weight="700" fill="${hot ? '#D9381E' : ph}">${hot ? 'LOCKED' : 'TRACK'}</text>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 360" width="960" height="360">
  <defs><linearGradient id="sw-${theme}" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="${ph}" stop-opacity="0"/><stop offset="100%" stop-color="${ph}" stop-opacity="0.34"/></linearGradient></defs>
  <rect width="960" height="360" fill="${bg}"/>
  <rect x="18" y="18" width="924" height="324" rx="10" fill="none" stroke="${border}" stroke-width="1"/>
  <text x="42" y="48" font-family="${MONO}" font-size="10.5" letter-spacing="1.4" font-weight="600" fill="${muted}">REPO SONAR &amp; PUSH RADAR · @${esc(GH_USER)}</text>
  <text x="918" y="48" text-anchor="end" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${ph}">RING 0 LOCK: ${esc(clip(active.label, 14).toUpperCase())}</text>
  <line x1="42" y1="62" x2="918" y2="62" stroke="${border}" stroke-width="1"/>
  <circle cx="${cx}" cy="${cy}" r="126" fill="${panel}" stroke="${ph}" stroke-width="1.6"/>
  <circle cx="${cx}" cy="${cy}" r="88" fill="none" stroke="${border}" stroke-dasharray="3 4"/>
  <circle cx="${cx}" cy="${cy}" r="48" fill="none" stroke="${border}" stroke-dasharray="3 4"/>
  <line x1="${cx - 126}" y1="${cy}" x2="${cx + 126}" y2="${cy}" stroke="${border}" stroke-width="0.9"/>
  <line x1="${cx}" y1="${cy - 126}" x2="${cx}" y2="${cy + 126}" stroke="${border}" stroke-width="0.9"/>
  <g><path d="M ${cx} ${cy} L ${cx} ${cy - 126} A 126 126 0 0 1 ${cx + 90} ${cy - 88} Z" fill="url(#sw-${theme})"/><line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - 126}" stroke="${ph}" stroke-width="2"/><animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="6.5s" repeatCount="indefinite"/></g>
  ${blips}
  <rect x="444" y="84" width="474" height="230" rx="8" fill="${panel}" stroke="${border}" stroke-width="1"/>
  <text x="462" y="108" font-family="${MONO}" font-size="10" letter-spacing="1.2" font-weight="700" fill="${muted}">ACTIVE REPOSITORY CONTACTS</text>${logs}
</svg>`;
}

function terraceSvg(repos, theme) {
  const dark = theme === 'dark';
  const bg = dark ? '#0D1117' : '#F4F1EA';
  const sky = dark ? '#131A26' : '#ECE6D8';
  const border = dark ? '#273142' : '#D9D2C2';
  const ink = dark ? '#F3F4F6' : '#181816';
  const muted = dark ? '#94A3B8' : '#66635B';
  const active = repos[0];
  const slot = slotOrder(repos);
  const gy = 290;
  const hs = slot.map((r) => Math.min(168, Math.max(76, 78 + Math.round(Math.log10((r.sizeKb || 100) + 20) * 26))));
  const ai = Math.max(0, slot.findIndex((r) => r.id === active.id));
  const acx = 66 + ai * 106 + 38; const aty = gy - hs[ai]; const cmy = aty - 46;
  const bldgs = slot.map((r, i) => {
    const x = 66 + i * 106; const h = hs[i]; const y = gy - h;
    const hot = r.id === active.id; const col = langColor(r.language);
    let win = '';
    for (let ry = 0; ry < Math.min(Math.floor((h - 24) / 16), 7); ry++) {
      for (let rx = 0; rx < 3; rx++) {
        const lit = hot || (i + ry + rx) % 3 === 0;
        win += `<rect x="${x + 15 + rx * 18}" y="${y + 14 + ry * 16}" width="10" height="8" rx="1" fill="${lit ? (hot ? '#FBBF24' : col) : (dark ? '#263042' : '#E7E2D5')}"/>`;
      }
    }
    return `<rect x="${x}" y="${y}" width="76" height="${h}" rx="3" fill="${hot ? (dark ? '#1E293B' : '#262420') : (dark ? '#161D29' : '#FFFFFF')}" stroke="${hot ? '#D9381E' : border}" stroke-width="${hot ? 2 : 1.1}"/>
      <rect x="${x}" y="${y}" width="76" height="4" fill="${hot ? '#D9381E' : col}"/>${win}
      <text x="${x + 38}" y="${gy + 18}" text-anchor="middle" font-family="${MONO}" font-size="8.6" font-weight="${hot ? '700' : '600'}" fill="${hot ? '#D9381E' : ink}">${esc(clip(r.label, 13))}</text>
      <text x="${x + 38}" y="${gy + 31}" text-anchor="middle" font-family="${MONO}" font-size="8" fill="${muted}">${esc(ago(r.pushedAt))}</text>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 360" width="960" height="360">
  <rect width="960" height="360" fill="${bg}"/><rect x="42" y="70" width="876" height="220" rx="6" fill="${sky}"/>
  <rect x="18" y="18" width="924" height="324" rx="10" fill="none" stroke="${border}" stroke-width="1"/>
  <text x="42" y="48" font-family="${MONO}" font-size="10.5" letter-spacing="1.4" font-weight="600" fill="${muted}">LIVING COMMIT SKYLINE · @${esc(GH_USER)}</text>
  <text x="918" y="48" text-anchor="end" font-family="${MONO}" font-size="10.5" font-weight="700" fill="#D9381E">CRANE ACTIVE ON: ${esc(clip(active.label, 14).toUpperCase())}</text>
  <line x1="42" y1="62" x2="918" y2="62" stroke="${border}" stroke-width="1"/>${bldgs}
  <line x1="${acx - 30}" y1="${aty}" x2="${acx - 30}" y2="${cmy}" stroke="#D9381E" stroke-width="3.5"/>
  <line x1="${acx - 52}" y1="${cmy}" x2="${acx + 46}" y2="${cmy}" stroke="#D9381E" stroke-width="3.5"/>
  <g><line x1="${acx + 12}" y1="${cmy}" x2="${acx + 12}" y2="${cmy + 26}" stroke="${ink}" stroke-width="1.3"/><rect x="${acx + 4}" y="${cmy + 26}" width="16" height="9" rx="1.5" fill="#D9381E"/><animateTransform attributeName="transform" type="translate" values="0 0; 0 10; 0 0" dur="2.6s" repeatCount="indefinite"/></g>
  <line x1="42" y1="${gy}" x2="918" y2="${gy}" stroke="${dark ? '#1F2937' : '#1C1C1A'}" stroke-width="3"/>
</svg>`;
}

function neuralSvg(repos, theme) {
  const dark = theme === 'dark';
  const bg = dark ? '#0A0C14' : '#F6F6FA';
  const panel = dark ? '#121626' : '#FFFFFF';
  const border = dark ? '#262C42' : '#DCDCE8';
  const ink = dark ? '#F1F5F9' : '#161622';
  const muted = dark ? '#94A3B8' : '#5F6275';
  const active = repos[0];
  const slot = slotOrder(repos);
  const hubs = [
    { key: 'TypeScript', label: 'TS HUB', x: 148, y: 108, col: '#3B82F6' },
    { key: 'JavaScript', label: 'JS HUB', x: 148, y: 174, col: '#F59E0B' },
    { key: 'Python', label: 'PY HUB', x: 148, y: 240, col: '#10B981' },
    { key: 'Other', label: 'KT / HTML', x: 148, y: 302, col: '#A855F7' },
  ];
  const hubOf = (lang) => hubs.find((h) => h.key === lang) || hubs[3];
  const aHub = hubOf(active.language);
  const npts = [
    { x: 432, y: 102 }, { x: 432, y: 168 }, { x: 432, y: 234 }, { x: 432, y: 300 },
    { x: 718, y: 102 }, { x: 718, y: 168 }, { x: 718, y: 234 }, { x: 718, y: 300 },
  ];
  const edges = slot.map((r, i) => {
    const h = hubOf(r.language); const n = npts[i]; if (!n) return '';
    const same = h.key === aHub.key; const hot = r.id === active.id;
    const d = `M ${h.x + 56} ${h.y} C ${h.x + 145} ${h.y}, ${n.x - 110} ${n.y}, ${n.x - 78} ${n.y}`;
    return `<path d="${d}" fill="none" stroke="${same ? h.col : border}" stroke-width="${hot ? 3 : same ? 1.8 : 1.1}"/>
      ${same ? `<circle r="${hot ? 4.2 : 2.8}" fill="${h.col}"><animateMotion dur="${hot ? '1.7s' : '3.6s'}" repeatCount="indefinite" path="${d}"/></circle>` : ''}`;
  }).join('');
  const hubEls = hubs.map((h) => {
    const on = h.key === aHub.key;
    return `<rect x="${h.x - 56}" y="${h.y - 20}" width="112" height="40" rx="20" fill="${on ? h.col : panel}" stroke="${h.col}" stroke-width="${on ? 2 : 1.4}"/>
      <text x="${h.x}" y="${h.y + 4}" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${on ? '#0A0C14' : ink}">${h.label}</text>`;
  }).join('');
  const nodeEls = slot.map((r, i) => {
    const n = npts[i]; if (!n) return '';
    const h = hubOf(r.language); const hot = r.id === active.id;
    return `<rect x="${n.x - 78}" y="${n.y - 21}" width="156" height="42" rx="7" fill="${hot ? (dark ? '#1D2238' : '#EEF2FF') : panel}" stroke="${hot ? h.col : border}" stroke-width="${hot ? 2.2 : 1}"/>
      <circle cx="${n.x - 61}" cy="${n.y}" r="4.5" fill="${h.col}"/>
      <text x="${n.x - 49}" y="${n.y - 2}" font-family="${MONO}" font-size="10.5" font-weight="${hot ? '700' : '600'}" fill="${ink}">${esc(clip(r.label, 12))}</text>
      <text x="${n.x - 49}" y="${n.y + 12}" font-family="${MONO}" font-size="8.5" fill="${hot ? h.col : muted}">${esc(ago(r.pushedAt))}</text>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 360" width="960" height="360">
  <rect width="960" height="360" fill="${bg}"/>
  <rect x="18" y="18" width="924" height="324" rx="10" fill="none" stroke="${border}" stroke-width="1"/>
  <text x="42" y="48" font-family="${MONO}" font-size="10.5" letter-spacing="1.4" font-weight="600" fill="${muted}">NEURAL PUSH WEB · @${esc(GH_USER)}</text>
  <text x="918" y="48" text-anchor="end" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${aHub.col}">ACTIVE PATHWAY: ${aHub.label} → ${esc(clip(active.label, 14).toUpperCase())}</text>
  <line x1="42" y1="62" x2="918" y2="62" stroke="${border}" stroke-width="1"/>${edges}${hubEls}${nodeEls}
</svg>`;
}

const GENERATORS = {
  transit: transitSvg,
  gravity: gravitySvg,
  circuit: circuitSvg,
  radar: radarSvg,
  terrace: terraceSvg,
  neural: neuralSvg,
};

const ORDER = [
  { id: 'transit', title: 'Repo Transit Metro Map' },
  { id: 'gravity', title: 'Live Push Gravity Well' },
  { id: 'circuit', title: 'Push-Reactive PCB Grid' },
  { id: 'radar', title: 'Repo Sonar & Push Radar' },
  { id: 'terrace', title: 'Living Commit Skyline' },
  { id: 'neural', title: 'Push-Driven Neural Web' },
];

const ROTATE = process.argv.includes('--rotate');
const READMES_DIR = path.resolve(process.cwd(), 'readmes');
const ROOT_README = path.resolve(process.cwd(), 'README.md');
const BIO = "I turn messy real-world problems into structured systems — from hospital workflows and collaborative editors to LLM semantic search, Android apps, and SQL/Python analytics.";
const CURRENTLY = "Hospital IMS & applied AI experiments";
const STACK_TEXT = "TypeScript · Python · JavaScript · Kotlin · Java · SQL · React · Node.js";
const LOCATION = "India (IST)";
const STATUS = "Open to SWE, Data & AI collabs";
const EMAIL = "srai21029@gmail.com";
const WEBSITE = "https://shubham-rai-portfolio-showcase.lovable.app/";
const DISPLAY_NAME = "Shubham Kumar Rai";

function buildDailyReadme(dayIdx, repos) {
  const item = ORDER[dayIdx];
  const next = ORDER[(dayIdx + 1) % ORDER.length];
  const latest = repos[0];
  const tabUrl = `https://github.com/${GH_USER}?tab=repositories`;
  const rows = repos.slice(0, 6).map((r) =>
    `| [**${r.fullName}**](${r.url}) | ${r.summary.replaceAll('|', '/')} | \`${r.language}\` | ${ago(r.pushedAt)} |`
  ).join('\n');

  return `<a href="${tabUrl}">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/${item.id}-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./assets/${item.id}-light.svg">
  <img alt="${esc(DISPLAY_NAME)} — ${item.title} (Day ${dayIdx + 1} of 6)" src="./assets/${item.id}-light.svg" width="100%">
</picture>
</a>

<br>

<sub><strong>Day ${dayIdx + 1} of 6 · ${esc(item.title)}</strong> · Tomorrow: <strong>${esc(next.title)}</strong> · Auto-refreshes every 15 minutes · Live across all <a href="${esc(tabUrl)}"><strong>@${esc(GH_USER)}</strong></a> repos</sub>

### ⚡ Latest Push Signal

> **[${esc(latest.fullName)}](${esc(latest.url)})** · \`${esc(latest.language)}\` · **${ago(latest.pushedAt)}**<br>
> ${esc(latest.summary)}

### About

${BIO}

Currently building **${CURRENTLY}**.

### Live Tracked Repositories

| Repository | Summary | Stack | Last Push |
| :--- | :--- | :--- | :--- |
${rows}

<details>
<summary><strong>Stack, Links &amp; Contact</strong></summary>

<br>

- **Stack:** ${STACK_TEXT}
- **Location:** ${LOCATION}
- **Status:** ${STATUS}
- **Email:** [${EMAIL}](mailto:${EMAIL})
- **Portfolio:** [${WEBSITE}](${WEBSITE})
- **GitHub:** [@${GH_USER}](https://github.com/${GH_USER})

</details>
`;
}

async function main() {
  const repos = await fetchLiveRepos();
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  fs.writeFileSync(DATA_PATH, JSON.stringify({ updatedAt: new Date().toISOString(), user: GH_USER, repos }, null, 2));
  let count = 0;
  for (const [id, fn] of Object.entries(GENERATORS)) {
    for (const theme of ['light', 'dark']) {
      fs.writeFileSync(path.join(ASSETS_DIR, `${id}-${theme}.svg`), fn(repos, theme), 'utf8');
      count++;
    }
  }
  if (ROTATE) {
    fs.mkdirSync(READMES_DIR, { recursive: true });
    const parsedOverride = process.env.DAY_OVERRIDE !== undefined ? Number(process.env.DAY_OVERRIDE) : NaN;
    const todayIdx = Number.isInteger(parsedOverride)
      ? ((parsedOverride % 6) + 6) % 6
      : Math.floor(Date.now() / 86400000) % 6;
    ORDER.forEach((item, idx) => {
      const md = buildDailyReadme(idx, repos);
      fs.writeFileSync(path.join(READMES_DIR, `day-${idx + 1}-${item.id}.md`), md, 'utf8');
      if (idx === todayIdx) fs.writeFileSync(ROOT_README, md, 'utf8');
    });
    console.log(`Generated ${count} SVGs & rotated README.md -> Day ${todayIdx + 1}/6 (${ORDER[todayIdx].id}) for @${GH_USER}`);
  } else {
    console.log(`Generated ${count} live SVGs for @${GH_USER} (latest push: ${repos[0].fullName})`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
