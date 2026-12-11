/* ============================================================
   아르카나 사가 : 성역의 수호자 — client v5
   ============================================================ */
(() => {
"use strict";

const API_BASE = window.API_BASE || "api";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fmt = (n) => Math.round(n).toLocaleString("ko-KR");
const mmss = (s) => {
  s = Math.max(0, Math.round(s));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
};
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const COLS = 6, ROWS = 5, BASE_MOVE_MS = 5500;
const ATTR_ORDER = ["fire", "water", "wood", "light", "dark", "heart"];
const ATTR_KO = { fire: "불", water: "물", wood: "나무", light: "빛", dark: "어둠", heart: "회복" };
const ATTR_HEX = { fire: "#ff5b3d", water: "#39a9ff", wood: "#49d46e", light: "#ffd44a", dark: "#a774ff", heart: "#ff7ab0" };
/* 드롭 이미지 파일명 — 회복(heart)만 orb-heal.png */
const ORB_FILE = { fire: "fire", water: "water", wood: "wood", light: "light", dark: "dark", heart: "heal" };
const ORB_SRC = (a) => `assets/orb-${ORB_FILE[a] || a}.png`;
const RAR_STARS = { R: 1, SR: 2, SSR: 3, UR: 4 };

/* ---------- 드롭(오브) — 보석 팔레트 ----------
   [하이라이트, 밝은톤, 중간톤, 깊은톤, 그림자, 림라이트] */
const GRAD = {
  fire: ["#fff5df", "#ffc477", "#ff5f1f", "#c8170a", "#4a0400", "#ffd9a8"],
  water: ["#e9fdff", "#79e7ff", "#1f9bff", "#0a50c8", "#04163f", "#a9ecff"],
  wood: ["#f4ffe2", "#bdf76a", "#2fd45c", "#0b8c41", "#043318", "#caffa8"],
  light: ["#fffef2", "#ffeba0", "#ffc31d", "#d18400", "#573000", "#fff6cc"],
  dark: ["#f6ebff", "#cba8ff", "#8a3dff", "#4a12b5", "#190340", "#dcc0ff"],
  heart: ["#fff2f8", "#ffb6d6", "#ff5199", "#cb0f57", "#4c0322", "#ffd3e6"],
};

/* 속성별 내부 문양 — 불꽃·물방울·나뭇잎·별·초승달·하트 */
function orbGlyph(a) {
  const S = 'stroke="#ffffff" stroke-linejoin="round" stroke-linecap="round"';
  if (a === "fire") {
    return `<path d="M50 14c7 13 20 21 20 36a20 20 0 0 1-40 0c0-9 5-15 10-21 1 7 5 9 7 10 0-9 1-16 3-25z" fill="url(#mg-${a})" ${S} stroke-opacity=".85" stroke-width="2.6"/>
      <path d="M50 47c3.4 5.6 8 8.6 8 14.4a8 8 0 0 1-16 0c0-4.4 2.4-7 4.6-10 .8 3 2 4 3.4 4.4 0-3.2 0-6 1-8.8z" fill="#ffffff" fill-opacity=".78"/>`;
  }
  if (a === "water") {
    return `<path d="M50 13c13 21 22 32 22 43a22 22 0 0 1-44 0c0-11 9-22 22-43z" fill="url(#mg-${a})" ${S} stroke-opacity=".85" stroke-width="2.6"/>
      <path d="M36 53c1 8 6 13.5 13 15" fill="none" stroke="#ffffff" stroke-width="4" stroke-opacity=".58" stroke-linecap="round"/>
      <circle cx="58" cy="39" r="3.2" fill="#ffffff" opacity=".72"/>`;
  }
  if (a === "wood") {
    return `<path d="M22 74C22 44 42 20 82 18c2 32-16 56-48 58-6 0-12-2-12-2z" fill="url(#mg-${a})" ${S} stroke-opacity=".85" stroke-width="2.4"/>
      <path d="M28 70C44 56 58 40 76 26" fill="none" stroke="#ffffff" stroke-width="3" stroke-opacity=".6"/>
      <path d="M44 56l-3-13M57 43l-3-13M40 64l13 3M53 50l13 3" fill="none" stroke="#ffffff" stroke-width="2" stroke-opacity=".36"/>`;
  }
  if (a === "light") {
    return `<path d="M50 12l7.6 21L79 36l-17 15.2L67.4 73 50 62 32.6 73 38 51.2 21 36l21.4-3z" fill="url(#mg-${a})" ${S} stroke-opacity=".9" stroke-width="2.4"/>
      <circle cx="50" cy="43" r="7.6" fill="#ffffff" opacity=".58"/>
      <circle cx="79" cy="23" r="2.4" fill="#ffffff" opacity=".75"/>
      <circle cx="22" cy="30" r="1.7" fill="#ffffff" opacity=".6"/>`;
  }
  if (a === "dark") {
    return `<path d="M64 15a35 35 0 1 0 0 70 39 39 0 0 1 0-70z" fill="url(#mg-${a})" ${S} stroke-opacity=".8" stroke-width="2.4"/>
      <path d="M68 28l3.6 8.4 8.4 3.6-8.4 3.6L68 52l-3.6-8.4-8.4-3.6 8.4-3.6z" fill="#ffffff" fill-opacity=".7"/>
      <circle cx="34" cy="60" r="1.8" fill="#ffffff" opacity=".45"/>`;
  }
  return `<path d="M50 80C20 60 20 36 37 31c8-2 13 3 13 9 1-6 6-11 14-9 17 5 17 29-14 49z" fill="url(#mg-${a})" ${S} stroke-opacity=".85" stroke-width="2.6"/>
    <path d="M36 41c3.4-3.4 8-3 10 1.4" fill="none" stroke="#ffffff" stroke-width="3.4" stroke-opacity=".68"/>
    <circle cx="66" cy="35" r="2.4" fill="#ffffff" opacity=".55"/>`;
}

/* ------------------------------ master / profile ------------------------------ */
const M = {
  units: {}, unitList: [], mats: {}, matList: [],
  dungeons: [], dmap: {}, stages: {}, missions: { daily: [], weekly: [] },
  missionDefs: {}, rates: {}, cost: {}, checkin: [], aff: {}, attrKo: ATTR_KO,
  shop: [], shopById: {}, gemPacks: [], firstBonus: {}, const: {},
  notices: [], popupNotice: null, today: "", version: 2, banners: [], stageDetail: {},
};
const P = {
  gold: 0, gems: 0, rank: 1, exp: 0, expNeed: 120,
  stamina: 0, staminaMax: 30, nextRegenIn: 0, regenSec: 180,
  cost: 0, costMax: 100, slots: 25, slotsUsed: 0,
  units: [], unitMap: {}, materials: {}, party: [], clears: {},
  missions: {}, periods: {}, freePull: true, checkin: { day: 0, canClaim: true, rewards: [] },
  badges: {}, firstBuys: [], canEvolve: false, canPower: false,
};
let ACCOUNT = {};          // 로그인한 계정 {username,id} (없으면 게스트)
let ready = false;

/* ------------------------------ svg bits ------------------------------ */
function buildDefs() {
  $("#orb-defs").innerHTML = ATTR_ORDER.map((a) => {
    const [h, l, m, b, d, rim] = GRAD[a];
    return `<radialGradient id="g-${a}" cx="33%" cy="23%" r="92%">
      <stop offset="0%" stop-color="${h}"/><stop offset="24%" stop-color="${l}"/>
      <stop offset="56%" stop-color="${m}"/><stop offset="84%" stop-color="${b}"/>
      <stop offset="100%" stop-color="${d}"/>
    </radialGradient>
    <radialGradient id="core-${a}" cx="50%" cy="42%" r="50%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity=".34"/>
      <stop offset="42%" stop-color="${l}" stop-opacity=".28"/>
      <stop offset="100%" stop-color="${m}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow-${a}" cx="50%" cy="50%" r="50%">
      <stop offset="58%" stop-color="${l}" stop-opacity=".45"/>
      <stop offset="86%" stop-color="${m}" stop-opacity=".2"/>
      <stop offset="100%" stop-color="${m}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="mg-${a}" x1="0" y1="0" x2=".9" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity=".98"/>
      <stop offset="26%" stop-color="${h}"/>
      <stop offset="64%" stop-color="${l}"/>
      <stop offset="100%" stop-color="${m}"/>
    </linearGradient>
    <filter id="gs" x="-30%" y="-30%" width="160%" height="170%">
      <feDropShadow dx="0" dy="2" stdDeviation="1.3" flood-color="#000000" flood-opacity=".38"/>
    </filter>
    <linearGradient id="rim-${a}" x1=".14" y1="0" x2=".86" y2="1">
      <stop offset="0%" stop-color="#ffffff" stop-opacity=".95"/>
      <stop offset="42%" stop-color="${rim}"/>
      <stop offset="100%" stop-color="${b}"/>
    </linearGradient>`;
  }).join("") + `
    <radialGradient id="lootEgg" cx="36%" cy="26%" r="78%">
      <stop offset="0%" stop-color="#fffdf2"/><stop offset="55%" stop-color="#ffe6b8"/>
      <stop offset="100%" stop-color="#d9a24e"/>
    </radialGradient>`;
}

/** 전리품 아이콘 (알 · 상자) */
function lootSVG(kind) {
  if (kind === "egg") {
    return `<svg viewBox="0 0 24 24" class="loot-ico" aria-hidden="true">
      <ellipse cx="12" cy="13.2" rx="7" ry="8.8" fill="url(#lootEgg)" stroke="#a8802e" stroke-width="1"/>
      <ellipse cx="9.4" cy="9.4" rx="2.1" ry="2.9" fill="#ffffff" opacity=".8" transform="rotate(-20 9.4 9.4)"/>
      <circle cx="15" cy="16" r="1.1" fill="#e0b05e" opacity=".7"/>
      <circle cx="10.4" cy="16.6" r=".9" fill="#e0b05e" opacity=".55"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 24 24" class="loot-ico" aria-hidden="true">
    <rect x="2.6" y="6.6" width="18.8" height="13.4" rx="2.4" fill="#c1912f"/>
    <rect x="2.6" y="6.6" width="18.8" height="4.8" rx="2.2" fill="#f0d68e"/>
    <rect x="10.4" y="6.6" width="3.2" height="13.4" fill="#a12a24"/>
    <rect x="2.6" y="10.6" width="18.8" height="2.4" fill="#a12a24" opacity=".9"/>
    <rect x="2.6" y="6.6" width="18.8" height="13.4" rx="2.4" fill="none" stroke="#7d5a13" stroke-width=".8"/>
  </svg>`;
}

/* 3D 유리 젤리 젬 드롭 — 256px PNG 에셋(assets/orb-*.png)을 그대로 그린다.
   드래그·매칭 이펙트는 .orb / .orb-in CSS 가 담당. */
function orbImg(a) {
  return `<img class="orb-img" src="${ORB_SRC(a)}" alt="" draggable="false" decoding="async">`;
}
/** 첫 전투 전에 6종 이미지를 미리 받아 둔다(교체 시 깜빡임 방지) */
function preloadOrbs() {
  ATTR_ORDER.forEach((a) => { const im = new Image(); im.src = ORB_SRC(a); });
}

/** 다층 패싯 · 유리 반사 · 림라이트 · 내부 코어 발광을 가진 보석 드롭 (구버전 SVG, 참고용) */
function orbSVG(a) {
  return `<svg viewBox="0 0 100 100" class="orb-svg" aria-hidden="true">
    <circle cx="50" cy="50" r="47" fill="url(#glow-${a})"/>
    <circle cx="50" cy="50" r="40.5" fill="url(#g-${a})"/>
    <g>
      <path d="M50 9.5 L78.6 25.4 L50 50 Z" fill="#ffffff" fill-opacity=".22"/>
      <path d="M78.6 25.4 L90.5 50 L50 50 Z" fill="#ffffff" fill-opacity=".08"/>
      <path d="M90.5 50 L78.6 74.6 L50 50 Z" fill="#000000" fill-opacity=".1"/>
      <path d="M78.6 74.6 L50 90.5 L50 50 Z" fill="#000000" fill-opacity=".16"/>
      <path d="M50 90.5 L21.4 74.6 L50 50 Z" fill="#000000" fill-opacity=".22"/>
      <path d="M21.4 74.6 L9.5 50 L50 50 Z" fill="#000000" fill-opacity=".14"/>
      <path d="M9.5 50 L21.4 25.4 L50 50 Z" fill="#ffffff" fill-opacity=".07"/>
      <path d="M21.4 25.4 L50 9.5 L50 50 Z" fill="#ffffff" fill-opacity=".15"/>
    </g>
    <g fill="none" stroke="#ffffff" stroke-opacity=".15" stroke-width=".9">
      <path d="M50 9.5 L78.6 25.4 L90.5 50 L78.6 74.6 L50 90.5 L21.4 74.6 L9.5 50 L21.4 25.4 Z"/>
      <path d="M50 9.5 L50 90.5 M9.5 50 L90.5 50 M21.4 25.4 L78.6 74.6 M78.6 25.4 L21.4 74.6"/>
    </g>
    <circle cx="50" cy="46" r="27" fill="url(#core-${a})"/>
    <g transform="translate(50 50) scale(.44) translate(-50 -50)" filter="url(#gs)">${orbGlyph(a)}</g>
    <circle cx="50" cy="50" r="40.2" fill="none" stroke="#000000" stroke-opacity=".28" stroke-width="1.6"/>
    <circle cx="50" cy="50" r="39.4" fill="none" stroke="url(#rim-${a})" stroke-width="2.4" stroke-opacity=".8"/>
    <path d="M15.5 34 A40 40 0 0 1 62 11.5" fill="none" stroke="#ffffff" stroke-opacity=".66" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="33" cy="25" rx="12.5" ry="6.2" fill="#ffffff" opacity=".34" transform="rotate(-30 33 25)"/>
    <ellipse cx="32" cy="24.4" rx="5.6" ry="2.7" fill="#ffffff" opacity=".92" transform="rotate(-30 32 24.4)"/>
    <circle cx="42" cy="35" r="1.4" fill="#ffffff" opacity=".6"/>
    <path d="M71 21l1.4 4.2 4.2 1.4-4.2 1.4L71 32.2l-1.4-4.2-4.2-1.4 4.2-1.4z" fill="#ffffff" opacity=".7"/>
    <circle cx="66.5" cy="70" r="2.6" fill="#ffffff" opacity=".22"/>
    <path d="M24 73 A33 33 0 0 0 76 73" fill="none" stroke="#ffffff" stroke-opacity=".16" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

const ICONS = {
  sword: '<path d="M17 4l3 3-8.5 8.5-3-3z"/><path d="M7 13l4 4-3 3-4-4z"/><path d="M4 20l3-3"/>',
  team: '<circle cx="12" cy="8" r="3.2"/><path d="M5.5 19c0-3.2 2.9-5 6.5-5s6.5 1.8 6.5 5"/><circle cx="18" cy="9" r="2.2"/><path d="M18 14c1.8.2 3 1.4 3 3"/>',
  gem: '<path d="M12 3l6 5-6 13-6-13z"/><path d="M6 8h12"/><path d="M12 3v18"/>',
  bag: '<path d="M5 8h14l-1.4 12H6.4z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  scroll: '<path d="M6 4h11a2 2 0 0 1 0 4h-1v10a2 2 0 0 0 2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 1-2z"/><path d="M9 9h6M9 13h6"/>',
  crown: '<path d="M4 18h16l-1.4-9-4.1 3.2L12 6 9.5 12.2 5.4 9z"/><path d="M5 20h14"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.6v.4"/><path d="M12 17.2h.01"/>',
  box: '<path d="M3 8l9-4 9 4-9 4z"/><path d="M3 8v8l9 4 9-4V8"/><path d="M12 12v8"/>',
  power: '<path d="M12 3l2.2 5.6L20 11l-5.8 2.4L12 19l-2.2-5.6L4 11l5.8-2.4z"/>',
  evo: '<path d="M7 17l4-10 3 6 3-4 2 8z"/><path d="M4 20h16"/>',
  stamina: '<path d="M13 3L6 13h4l-1 8 7-10h-4z"/>',
  rune: '<path d="M9 4v16"/><path d="M9 4l7 6-7 6"/><path d="M15 20l-4-3"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5A2.5 2.5 0 0 1 20 22z"/>',
  notice: '<path d="M4 9.5V14l2 1 9 5V4L6 8.5z"/><path d="M6 8.5h12"/><path d="M18 9c1.4 1.6 1.4 5 0 6"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3.2v2.2M12 18.6v2.2M3.2 12h2.2M18.6 12h2.2M5.8 5.8l1.6 1.6M16.6 16.6l1.6 1.6M18.2 5.8l-1.6 1.6M7.4 16.6l-1.6 1.6"/>',
};
function paintIcons() {
  $$("[data-i]").forEach((n) => {
    const k = n.dataset.i;
    if (!ICONS[k]) return;
    n.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[k]}</svg>`;
  });
}

/* ------------------------------ material icons ------------------------------ */
const MAT_SHAPE = {
  metal: '<path d="M15 25h34l7 12-9 11H17L8 37z"/><path d="M15 25l9 12-7 11M49 25l-9 12 7 11" stroke-width="2" opacity=".55"/><path d="M22 33h20" stroke-width="2.4" opacity=".8"/>',
  king: '<path d="M16 44h32l-3-19-8 7-5-12-5 12-8-7z"/><path d="M20 47h24" stroke-width="3"/>',
  rune: '<path d="M24 15v34" stroke-width="5"/><path d="M24 17l16 12M24 31l16 16" stroke-width="5"/>',
  spirit: '<path d="M32 12l14 15-14 25-14-25z"/><path d="M32 12v40M18 27h28" stroke-width="2.4"/>',
  seed: '<path d="M32 15c11 11 13 20 7 28-4 6-14 6-18 0-6-8-4-17 11-28z"/><path d="M32 25v20" stroke-width="2.6"/><path d="M32 30l7-4" stroke-width="2.6"/>',
  flower: '<circle cx="32" cy="32" r="6"/><circle cx="32" cy="17" r="6.4"/><circle cx="45" cy="25" r="6.4"/><circle cx="45" cy="40" r="6.4"/><circle cx="32" cy="47" r="6.4"/><circle cx="19" cy="40" r="6.4"/><circle cx="19" cy="25" r="6.4"/>',
};
function matIcon(id, cls = "mi") {
  const m = M.mats[id];
  if (!m) return `<span class="${cls}"></span>`;
  const c = ATTR_HEX[m.attr] || "#cccccc";
  return `<span class="${cls}"><svg viewBox="0 0 64 64" aria-hidden="true">
    <rect x="2" y="2" width="60" height="60" rx="13" fill="#0a0f1a" stroke="${c}55" stroke-width="2"/>
    <rect x="2" y="2" width="60" height="60" rx="13" fill="url(#mg-${m.attr})" opacity=".17"/>
    <g fill="url(#mg-${m.attr})" stroke="#ffffff55" stroke-width="1.6" stroke-linejoin="round"
       stroke-linecap="round" opacity=".96">${MAT_SHAPE[m.kind] || MAT_SHAPE.rune}</g>
  </svg></span>`;
}
function attrBadge(a) {
  return `<span class="attr-badge" style="background:radial-gradient(circle at 35% 30%,#ffffffcc,${ATTR_HEX[a]} 62%,#00000066)">${ATTR_KO[a]}</span>`;
}
function attrDot(a) {
  return `<i class="attr-dot" style="background:${ATTR_HEX[a]};box-shadow:0 0 6px ${ATTR_HEX[a]}"></i>`;
}
function rarityStars(r) {
  const n = RAR_STARS[r] || 1;
  return "★".repeat(n) + "☆".repeat(4 - n);
}

/* ------------------------------ api ------------------------------ */
const TOKEN_KEY = "arcana.token";
function getToken() { try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (e) { return ""; } }
function saveToken(t) {
  try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); }
  catch (e) { /* 저장 불가 환경 */ }
}
async function api(path, opts = {}) {
  const head = { "Content-Type": "application/json" };
  const tk = getToken();
  if (tk) head.Authorization = "Bearer " + tk;
  const res = await fetch(`${API_BASE}/${path}`, {
    cache: "no-store",
    ...opts,
    headers: Object.assign(head, (opts && opts.headers) || {}),
  });
  let data = null;
  try { data = await res.json(); } catch (e) { data = null; }
  if (!res.ok || !data || data.ok === false) {
    const err = new Error((data && data.error) || "서버와 연결하지 못했습니다.");
    err.data = data;
    throw err;
  }
  return data;
}

function applyMaster(d) {
  M.unitList = d.units || [];
  M.units = {};
  M.unitList.forEach((u) => { M.units[u.id] = u; });
  M.matList = d.materials || [];
  M.mats = {};
  M.matList.forEach((m) => { M.mats[m.id] = m; });
  M.dungeons = d.dungeons || [];
  M.dmap = {};
  M.stages = {};
  M.dungeons.forEach((x) => {
    M.dmap[x.id] = x;
    (x.stages || []).forEach((s) => { M.stages[s.id] = Object.assign(M.stages[s.id] || {}, s); });
  });
  M.stageDetail = {};
  M.missions = d.missions || { daily: [], weekly: [] };
  M.missionDefs = {};
  ["daily", "weekly"].forEach((g) => (M.missions[g] || []).forEach((m) => { M.missionDefs[m.id] = m; }));
  M.rates = d.rates || {};
  M.cost = d.gachaCost || {};
  M.checkin = d.checkin || [];
  M.aff = d.aff || {};
  M.shop = d.shop || [];
  M.shopById = {};
  M.shop.forEach((s) => { M.shopById[s.id] = s; });
  M.gemPacks = d.gemPacks || [];
  M.firstBonus = d.firstBonus || {};
  M.const = d.const || {};
  M.notices = d.notices || [];
  M.banners = d.banners || [];
  M.popupNotice = d.popupNotice || null;
  M.today = d.today || new Date().toISOString().slice(0, 10);
  M.version = d.version || 2;
  buildDexIndex();
}

const ROLE_KO = { attacker: "어태커", balance: "밸런스", support: "서포트" };

/* /api/units — 250종 도감 마스터 인덱스(경량 배열)를 화면이 쓰는 형태로 펼친다.
   스킬·리더·각성 문구는 사전으로 한 번만 오고, 유닛 행은 배열로 온다. */
function hydrateUnits(d) {
  const sk = d.skills || [], ld = d.leaders || [], pv = d.passives || [], evos = d.evos || {};
  const LV = (M.const && M.const.levelMax) || { R: 30, SR: 50, SSR: 70, UR: 90 };
  M.unitList = (d.units || []).map((r) => {
    const u = {
      id: r[0], name: r[1], title: r[2], attr: r[3], rarity: r[4], role: r[5],
      roleKo: ROLE_KO[r[5]] || r[5], cost: r[6], art: r[7],
      skill: sk[r[8]] || {}, leader: ld[r[9]] || {}, passive: pv[r[10]] || null,
      hp: r[11], atk: r[12], rec: r[13], levelMax: LV[r[4]] || 70,
      enemy: !!r[14], tint: r[15] || 0,
    };
    const ev = evos[u.id];
    if (ev) {
      u.evo = {
        to: ev.t, gold: ev.g,
        mats: (ev.m || []).map((x) => ({ id: x[0], n: x[1] })),
        units: (ev.u || []).map((x) => ({ id: x[0], n: x[1] })),
      };
    }
    return u;
  });
  M.units = {};
  M.unitList.forEach((u) => { M.units[u.id] = u; });
  M.unitCount = d.count || M.unitList.length;
  buildDexIndex();
}

function applyProfile(p) {
  Object.assign(P, p);
  P.unitMap = {};
  (p.units || []).forEach((u) => { P.unitMap[u.id] = u; });
  updateHud();
  updateBadges();
  if (ready) rerender();
}

/* ------------------------------ hud / badges ------------------------------ */
function updateHud() {
  $("#hud-rank").textContent = P.rank;
  const pct = P.expNeed ? Math.min(100, (P.exp / P.expNeed) * 100) : 0;
  $("#hud-exp-fill").style.width = pct + "%";
  $("#hud-exp-text").textContent = `${fmt(P.exp)} / ${fmt(P.expNeed)}`;
  $("#hud-gold").textContent = fmt(P.gold);
  $("#hud-gems").textContent = fmt(P.gems);
  $("#hud-stam").textContent = `${P.stamina}/${P.staminaMax}`;
  updateStamTimer();
}
function updateStamTimer() {
  const el = $("#hud-stam-timer");
  if (P.stamina >= P.staminaMax) { el.textContent = "MAX"; return; }
  el.textContent = mmss(P.nextRegenIn);
}
setInterval(() => {
  if (!ready) return;
  if (P.stamina >= P.staminaMax) { updateStamTimer(); return; }
  P.nextRegenIn -= 1;
  if (P.nextRegenIn <= 0) {
    P.stamina = Math.min(P.staminaMax, P.stamina + 1);
    P.nextRegenIn = P.regenSec || 180;
    $("#hud-stam").textContent = `${P.stamina}/${P.staminaMax}`;
  }
  updateStamTimer();
}, 1000);

function updateBadges() {
  const b = P.badges || {};
  $("#dot-tab-char").classList.toggle("on", !!b.character);
  $("#dot-tab-gacha").classList.toggle("on", !!b.gacha);
  $("#dot-tab-more").classList.toggle("on", !!b.mission);
  $("#dot-more-mission").classList.toggle("on", !!b.mission);
  updateNoticeBadge();
  const cp = P.canPower, ce = P.canEvolve;
  const near = P.slotsUsed >= P.slots;
  $("#dot-hub-power").classList.toggle("on", !!cp);
  $("#dot-hub-evo").classList.toggle("on", !!ce);
  $("#dot-hub-box").classList.toggle("on", near);
  const ddx = $("#dot-hub-dex");
  if (ddx) ddx.classList.remove("on");
  $("#dot-hub-party").classList.remove("on");
}

/* ------------------------------ toast / modal ------------------------------ */
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2100);
}
function openModal(html, opts) {
  const root = $("#modal-root");
  const o = typeof opts === "string" ? { variant: opts } : (opts || {});
  const v = o.variant ? " v-" + o.variant : "";
  root.innerHTML = `<div class="backdrop${v}"><div class="sheet${v}">${html}</div></div>`;
  root.classList.add("show");
  const bd = root.querySelector(".backdrop");
  // 바깥(백드롭)을 탭하면 닫기 — 카드·버튼 등 내용물 탭은 그대로 동작
  if (bd) bd.addEventListener("click", (e) => {
    if (e.target !== bd) return;
    closeModal();
    if (typeof o.onClose === "function") o.onClose();
  });
  return root;
}
function closeModal() {
  const root = $("#modal-root");
  root.classList.remove("show");
  root.innerHTML = "";
}
function modalClosed() { return !$("#modal-root").classList.contains("show"); }

/* 길게 누르면 상세 (모든 캐릭터 카드 공통) */
let lastLongPress = 0;
function lpSwallow() { return Date.now() - lastLongPress < 700; }
function bindLongPress(selector, attr) {
  $$(selector).forEach((el) => {
    const id = el.dataset[attr || "unit"];
    if (!id) return;
    let timer = null;
    const clear = () => { clearTimeout(timer); timer = null; el.classList.remove("pressing"); };
    el.addEventListener("pointerdown", () => {
      clear();
      el.classList.add("pressing");
      timer = setTimeout(() => {
        timer = null;
        el.classList.remove("pressing");
        lastLongPress = Date.now();
        if (SETTINGS.vibe && navigator.vibrate) { try { navigator.vibrate(12); } catch (e) { /* noop */ } }
        openUnitDetail(id);
      }, 500);
    });
    ["pointerup", "pointercancel", "pointerleave", "pointermove"].forEach((ev) => el.addEventListener(ev, clear));
  });
}

/* ------------------------------ navigation ------------------------------ */
const TABS = ["dungeon", "char", "shop", "gacha", "more"];
const SCR = {
  dungeon: "scr-dungeon", stages: "scr-stages", play: "scr-play",
  char: "scr-char", party: "scr-party", box: "scr-box", power: "scr-power", evo: "scr-evo",
  dex: "scr-dex",
  shop: "scr-shop", "shop-gems": "scr-shop-gems", "shop-stam": "scr-shop-stam",
  "shop-slots": "scr-shop-slots", "shop-mat": "scr-shop-mat",
  gacha: "scr-gacha", more: "scr-more", mission: "scr-mission", rank: "scr-rank",
  notice: "scr-notice", settings: "scr-settings", help: "scr-help",
};
const RENDER = {
  dungeon: renderDungeon, stages: renderStages, char: renderChar, party: renderParty,
  box: renderBox, power: renderPower, evo: renderEvo, dex: renderDex, shop: renderShop,
  "shop-gems": renderShopGems, "shop-stam": renderShopStam, "shop-slots": renderShopSlots,
  "shop-mat": renderShopMat,
  gacha: renderGacha, more: renderMore, mission: renderMissions, rank: renderRank,
  notice: renderNotices, settings: renderSettings, help: renderHelp,
};
let stack = ["dungeon"];
let current = "dungeon";

function go(name) {
  if (current === "play" && B.active) {
    pendingNav = name;
    askFlee();
    return;
  }
  if (stack[stack.length - 1] !== name) stack.push(name);
  showScreen(name);
}
function back() {
  if (current === "play" && B.active) { pendingNav = "back"; askFlee(); return; }
  stack.pop();
  if (!stack.length) stack = ["dungeon"];
  showScreen(stack[stack.length - 1]);
}
function tabTo(tab) {
  if (current === "play" && B.active) { pendingNav = "tab:" + tab; askFlee(); return; }
  stack = [tab];
  showScreen(tab);
}
function showScreen(name) {
  current = name;
  const root = name.split("-")[0];
  $$(".screen").forEach((s) => s.classList.remove("active"));
  const el = $("#" + (SCR[name] || "scr-dungeon"));
  if (el) el.classList.add("active");
  $$(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === stack[0]));
  $("#app").classList.toggle("playing", name === "play");
  if (RENDER[name]) RENDER[name]();
  if (el) el.scrollTop = 0;
}
function rerender() {
  if (RENDER[current]) RENDER[current]();
}

let pendingNav = null;
function askFlee() {
  openModal(`<h3>원정을 포기할까요?</h3><div class="sub">지금까지의 기록은 저장되지 않습니다.</div>
    <div class="btns"><button class="btn" data-x="stay">계속 전투</button>
    <button class="btn primary" data-x="flee">포기하고 나가기</button></div>`);
  $$("#modal-root [data-x]").forEach((b) => b.addEventListener("click", () => {
    const n = pendingNav; pendingNav = null;
    closeModal();
    if (b.dataset.x === "flee") {
      finishBattle(false, true);
      stack = ["dungeon"]; showScreen("dungeon");
    }
  }));
}

/* ------------------------------ helpers ------------------------------ */
function ownedUnits() {
  return (P.units || []).map((u) => ({ ...u, def: M.units[u.id] })).filter((u) => u.def);
}
function unitRow(id) { return P.unitMap[id]; }
function partyList() { return (P.party || []).filter(Boolean); }
function partyPower() {
  let hp = 0, atk = 0, rec = 0;
  partyList().forEach((id) => {
    const r = P.unitMap[id];
    if (!r) return;
    hp += r.hp; atk += r.atk; rec += r.rec;
  });
  return { hp, atk, rec, n: partyList().length,
    power: Math.round(atk * 2.4 + hp * 0.35 + rec * 1.2) };
}
function leaderOf(ids) {
  const first = (ids || [])[0];
  const def = first && M.units[first];
  return def ? def.leader : null;
}
function leaderPanelHtml(ids) {
  const L = leaderOf(ids);
  if (!L) {
    return `<div class="leader-panel"><span class="lp-ico">!</span>
      <div class="lp-body"><b>리더가 없습니다</b><span>1번 슬롯에 캐릭터를 배치하면 리더스킬이 적용됩니다.</span></div></div>`;
  }
  return `<div class="leader-panel"><span class="lp-ico">L</span>
    <div class="lp-body"><b>${esc(L.name)}</b><span>${esc(L.desc)}</span></div>
    <span class="lp-tag">적용 중</span></div>`;
}
function unitCard(u, opts = {}) {
  const d = u.def || M.units[u.id];
  const inParty = partyList().includes(u.id);
  const isLeader = partyList()[0] === u.id;
  const row = P.unitMap[u.id] || {};
  const lb = lbN(row);
  return `<button class="ugrid-card r-${d.rarity} lb-${lb} ${inParty ? "inparty" : ""}" data-unit="${u.id}" style="--lbcol:${ATTR_HEX[d.attr]}">
    <img src="${d.art}" alt="${esc(d.name)}" style="${tintCss(d)}">
    ${lbFx(lb)}
    <span class="ug-attr" style="background:radial-gradient(circle at 35% 30%,#ffffffcc,${ATTR_HEX[d.attr]} 62%,#00000066)">${ATTR_KO[d.attr]}</span>
    ${row.plus ? `<span class="ug-lb">+${row.plus}</span>` : ""}
    <span class="ug-lv">Lv.${row.level || 1}</span>
    ${row.evoReady ? '<span class="ug-evo">진화</span>' : ""}
    <div class="ug-foot"><b>${isLeader ? "L·" : ""}${esc(d.name)}</b><em>${d.rarity}</em></div>
  </button>`;
}
/* 한계돌파(+1~+4) · 색조(tint) 헬퍼 */
function tintCss(d) {
  return d && d.tint ? `filter:hue-rotate(${d.tint}deg) saturate(1.06)` : "";
}
function lbN(row) { return Math.min(4, Math.max(0, (row && row.plus) || 0)); }
function lbFx(n) {
  return n ? `<span class="lb-fx"><i></i><i></i><i></i></span>` : "";
}
function lbTag(n) {
  return n ? `<span class="lb-tag lb${n}">+${n}</span>` : "";
}

function attrCircle(a) {
  return `radial-gradient(circle at 35% 30%,#ffffffcc,${ATTR_HEX[a]} 62%,#00000066)`;
}

/* ============================================================
   던전 · 스테이지
   ============================================================ */
function dungeonClears(d) {
  let n = 0;
  (d.stages || []).forEach((s) => { if (P.clears[s.id] && P.clears[s.id].firstClear) n++; });
  return n;
}

let dungeonCat = "normal";
function renderDungeon() {
  const pw = partyPower();
  const cats = [["normal", "노멀 던전"], ["challenge", "챌린지"], ["special", "스페셜 던전"]];
  const catEl = $("#dungeon-cats");
  if (catEl) {
    catEl.innerHTML = cats.map(([k, l]) => {
      const n = (M.dungeons || []).filter((d) => (d.cat || "normal") === k).length;
      return `<button class="chip ${dungeonCat === k ? "on" : ""}" data-dc="${k}">${l} <em>${n}</em></button>`;
    }).join("");
    $$("#dungeon-cats [data-dc]").forEach((b) => b.addEventListener("click", () => {
      dungeonCat = b.dataset.dc;
      renderDungeon();
    }));
  }
  const catName = (cats.find((c) => c[0] === dungeonCat) || cats[0])[1];
  $("#dungeon-sub").textContent = pw.n
    ? `${catName} · 팀 전투력 ${fmt(pw.power)} · 코스트 ${P.cost}/${P.costMax}`
    : `${catName} · 팀을 편성하세요`;
  const strip = $("#dungeon-party");
  const ids = partyList();
  strip.innerHTML = [0, 1, 2, 3, 4].map((i) => {
    const id = ids[i];
    const d = id && M.units[id];
    if (!d) return `<div class="strip-empty">+</div>`;
    const r = P.unitMap[id] || {};
    const lb = lbN(r);
    return `<div class="strip-card lb-${lb} ${i === 0 ? "leader" : ""}" data-unit="${id}" style="--lbcol:${ATTR_HEX[d.attr]}">
      <img src="${d.art}" alt="${esc(d.name)}" style="${tintCss(d)}">
      ${lbFx(lb)}
      <span class="sc-attr" style="background:${attrCircle(d.attr)}">${ATTR_KO[d.attr]}</span>
      ${r.plus ? `<span class="sc-lb">+${r.plus}</span>` : ""}
      <span class="sc-lv">Lv.${r.level || 1}</span></div>`;
  }).join("");
  bindLongPress("#dungeon-party .strip-card");

  const list = (M.dungeons || []).filter((d) => (d.cat || "normal") === dungeonCat);
  $("#dungeon-list").innerHTML = list.map((d) => {
    const done = dungeonClears(d);
    const weak = (d.weak || []).map((a) => ATTR_KO[a]).join("·");
    const best = (d.stages || []).reduce((m, s) => Math.max(m, (P.clears[s.id] || {}).bestScore || 0), 0);
    const cat = d.cat || "normal";
    const sp = cat === "special";
    const ch = cat === "challenge";
    const first = (d.stages || [])[0];
    const dOpen = !first || stageUnlocked(first);
    const gateName = dOpen ? "" : (lockGateName(first) || "이전 던전 마지막 스테이지");
    const mods = ch ? `<span class="badge mod">DEF ×${(d.defMul || 1).toFixed(1)}</span>
            <span class="badge mod">광폭 ${Math.round((d.enrage || 0) * 100)}%</span>` : "";
    return `<button class="dungeon ${sp ? "special" : ""} ${ch ? "challenge" : ""} ${dOpen ? "" : "locked"}" data-d="${d.id}">
      <div class="dungeon-art"><img src="${d.art}" alt="${esc(d.name)}" style="${d.tint ? `filter:hue-rotate(${d.tint}deg) saturate(1.05)` : ""}">
        ${dOpen ? "" : '<span class="dungeon-lock">🔒</span>'}</div>
      <div class="dungeon-body">
        <div class="dungeon-title">
          <div class="d-name">${esc(d.name)}${sp ? '<span class="d-tag">스페셜</span>' : ""}${ch ? '<span class="d-tag ch">챌린지</span>' : ""}${dOpen ? "" : '<span class="d-tag lock">잠김</span>'}</div>
          <div class="d-boss">${attrDot(d.attr)}${esc(d.boss)} · ${esc(d.bossTitle)}</div>
          <div class="d-badges">
            <span class="badge clear">${done}/${(d.stages || []).length} 클리어</span>
            <span class="badge attr">약점 ${weak}</span>
            ${mods}
            ${best ? `<span class="badge gain">최고 ${fmt(best)}점</span>` : ""}
          </div>
          <div class="d-stages">${(d.stages || []).map((s) =>
            `<i class="${P.clears[s.id] && P.clears[s.id].firstClear ? "on" : ""}"></i>`).join("")}</div>
          ${dOpen ? "" : `<div class="d-locknote">🔒 『${esc(gateName)}』 클리어 시 열립니다</div>`}
        </div>
        <span class="dungeon-go ${dOpen ? "" : "locked"}">${dOpen ? "입장" : "잠김"}</span>
      </div>
    </button>`;
  }).join("");
  $$("#dungeon-list .dungeon").forEach((b) => b.addEventListener("click", () => {
    curDungeon = b.dataset.d;
    go("stages");
  }));
  const note = $("#dungeon-list").parentElement.querySelector(".foot-note");
  if (note) {
    note.textContent = dungeonCat === "special"
      ? "스페셜 던전은 소재 파밍 전용입니다. 층이 3개이며 스태미너 소모가 적고 드랍이 많습니다."
      : dungeonCat === "challenge"
        ? "챌린지 던전은 노멀 15개를 모두 진행한 뒤 열립니다. 적 DEF 3~4배 · 보스 선제공격 · 매 턴 광폭화 · 자가 회복에 주의하세요."
        : "노멀 던전 15개 × 5스테이지. 이전 던전의 마지막 층을 클리어하면 다음 던전이, 15번째 던전을 클리어하면 챌린지가 열립니다.";
  }
}

let curDungeon = "fire";
function stageUnlocked(s) {
  const un = P.unlocked;
  if (!un || !Object.keys(un).length) return true;   // 서버가 아직 안려준 경우(구버전) 막지 않음
  return un[s.id] !== false;
}
async function renderStages() {
  const d = M.dmap[curDungeon];
  if (!d) return;
  $("#stages-title").textContent = d.name;
  if (!M.stageDetail[curDungeon]) {
    $("#stage-list").innerHTML = `<p class="foot-note">스테이지 정보를 불러오는 중…</p>`;
    try {
      const r = await api(`stages?dungeon=${encodeURIComponent(curDungeon)}`);
      (r.stages || []).forEach((s) => { M.stages[s.id] = Object.assign(M.stages[s.id] || {}, s); });
      d.stages = (r.stages || []).map((s) => M.stages[s.id]);
      M.stageDetail[curDungeon] = true;
    } catch (e) {
      $("#stage-list").innerHTML = `<p class="foot-note">${esc(e.message)}</p>`;
      return;
    }
  }
  const done = dungeonClears(d);
  $("#stages-sub").textContent = `${d.boss} · ${done}/${(d.stages || []).length} 클리어 · 스태미너 ${P.stamina}/${P.staminaMax}`;
  $("#stages-weak").textContent = `약점 ${(d.weak || []).map((a) => ATTR_KO[a]).join("·")}`;
  $("#stage-list").innerHTML = (d.stages || []).map((s) => {
    const c = P.clears[s.id];
    const open = stageUnlocked(s);
    const drops = (s.drops || []).map((dr) => `<span class="drop-chip">${
      dr.k === "mat" ? matIcon(dr.id, "mi") : `<img src="${(M.units[dr.id] || {}).art || ""}" style="width:12px;height:12px;border-radius:2px;object-fit:cover">`
    }${dr.k === "mat" ? esc((M.mats[dr.id] || {}).short || "") : esc((M.units[dr.id] || {}).name || "")}<b>${dr.rate ? Math.round(dr.rate * 100) + "%" : "확정"}</b>×${dr.n}</span>`).join("");
    const enemy = (s.waveNames || []).join(" · ");
    return `<button class="stage-card ${c && c.firstClear ? "done" : ""} ${open ? "" : "locked"}" data-s="${s.id}" ${open ? "" : 'data-locked="1"'}>
      <div class="stage-art"><b>${s.floor}F</b><img src="${s.art}" alt="" style="${s.tint ? `filter:hue-rotate(${s.tint}deg) saturate(1.05)` : ""}">${open ? "" : '<span class="stage-lock">🔒</span>'}</div>
      <div class="stage-body">
        <div class="stage-name"><b>${esc(s.name)}</b>
          ${c && c.firstClear ? '<span class="stage-flag">CLEAR</span>' : ""}
          ${open ? "" : '<span class="stage-flag lock">잠김</span>'}</div>
        <div class="stage-enemy">${open ? esc(enemy) : "이전 스테이지 클리어 시 해금"}${
          s.defMul && s.defMul > 1.5 ? ` <i class="stagemod">DEF ×${Number(s.defMul).toFixed(1)}</i>` : ""}</div>
        <div class="stage-meta">
          <span class="cost">⚡${s.stamina}</span>
          <span class="exp">EXP +${fmt(s.exp)}</span>
          <span class="gold">🪙 +${fmt(s.gold)}</span>
          ${c && !c.firstClear ? "" : `<span class="exp">💎 첫 클리어 +${s.gems}</span>`}
        </div>
        <div class="stage-drops">${drops}${
          s.unitDrop && s.unitDrop.units && s.unitDrop.units.length
            ? `<span class="drop-chip foe-drop">👾 적 캐릭터<b>${Math.round(s.unitDrop.chance * 100)}%</b></span>` : ""}</div>
      </div>
      <span class="stage-go ${open ? (P.stamina < s.stamina ? "off" : "") : "locked"}">${open ? "입장" : "🔒"}</span>
    </button>`;
  }).join("");
  $$("#stage-list .stage-card").forEach((b) => b.addEventListener("click", () => {
    const s = M.stages[b.dataset.s];
    if (s && !stageUnlocked(s)) { showLockedStage(s); return; }
    confirmStage(b.dataset.s);
  }));
}
function lockGateName(s) {
  // 잠금 안내에 쓸 선행 스테이지 이름 (노멀·챌린지는 한 줄기, 스페셜은 따로)
  if (!s) return "이전 스테이지";
  const grp = (x) => (x && x.cat === "special" ? "special" : "story");
  if (s.cat === "special") {
    if (s.floor !== 1) return null;
    const f = M.dmap.fire && (M.dmap.fire.stages || [])[0];
    return f ? `${M.dmap.fire.name} · ${f.name}` : "화염 신전 첫 스테이지";
  }
  const d = M.dmap[s.dungeon];
  if (!d) return "이전 스테이지";
  if (s.floor > 1) { const p = (d.stages || [])[s.floor - 2]; return p ? p.name : null; }
  const di = (M.dungeons || []).findIndex((x) => x.id === d.id);
  for (let i = di - 1; i >= 0; i--) {
    const pd = M.dungeons[i];
    if (grp(pd) !== grp(d)) continue;
    const last = (pd.stages || [])[(pd.stages || []).length - 1];
    if (last) return `${pd.name} · ${last.name}`;
  }
  return null;
}
function showLockedStage(s) {
  const g = lockGateName(s);
  openModal(`<h3>잠긴 스테이지</h3>
    <div class="sub">${esc(s.name)} · ${s.floor}F</div>
    <div class="locked-note"><span class="lk-ico">🔒</span>
      <p>${g ? `『${esc(g)}』` : "이전 스테이지"}를 먼저 클리어하면 열립니다.</p></div>
    <div class="btns"><button class="btn primary" data-x="ok">알겠어요</button></div>`);
  const b = $("#modal-root [data-x=ok]");
  if (b) b.addEventListener("click", closeModal);
}

function confirmStage(id) {
  const s = M.stages[id];
  if (!s) return;
  const lack = P.stamina < s.stamina;
  const drops = (s.drops || []).map((dr) => `<div class="row"><span>${
    dr.k === "mat" ? esc(dr.name) : esc(dr.name) + " (캐릭터)"}</span>
    <b>${dr.rate ? Math.round(dr.rate * 100) + "%" : "확정"} ×${dr.n}</b></div>`).join("");
  const ids = partyList();
  const L = leaderOf(ids);
  const partyHtml = `<div class="entry-party">${[0, 1, 2, 3, 4].map((i) => {
    const id = ids[i];
    const d = id && M.units[id];
    if (!d) return `<span class="ep-slot empty">+</span>`;
    return `<span class="ep-slot ${i === 0 ? "leader" : ""}"><img src="${d.art}" alt="${esc(d.name)}">
      ${i === 0 ? '<i class="ep-crown">L</i>' : ""}<em>${esc(d.name)}</em></span>`;
  }).join("")}</div>
  <div class="entry-leader">${L
    ? `<b>리더스킬 · ${esc(L.name)}</b><span>${esc(L.desc)}</span>`
    : '<b>팀이 비어 있습니다</b><span>캐릭터 → 팀 편성에서 1번 슬롯에 리더를 지정하세요</span>'}</div>`;
  openModal(`<h3>${esc(s.name)}</h3>
    <div class="sub">${esc(M.dmap[s.dungeon].name)} · ${s.floor}층</div>
    ${partyHtml}
    <div class="rows">
      <div class="row"><span>적 구성</span><b>${(s.waves || s.waveNames || []).length} 웨이브</b></div>
      <div class="row"><span>약점 속성</span><b>${(s.weak || []).map((a) => ATTR_KO[a]).join("·")}</b></div>
      ${s.defMul && s.defMul > 1.5 ? `<div class="row"><span>적 방어력</span><b class="warn">×${Number(s.defMul).toFixed(1)}</b></div>` : ""}
      ${s.enrage ? `<div class="row"><span>광폭화</span><b class="warn">공격마다 +${Math.round(s.enrage * 100)}%</b></div>` : ""}
      ${s.bossHeal ? `<div class="row"><span>보스 자가 회복</span><b>매 턴 최대 HP의 ${Math.round(s.bossHeal * 100)}%</b></div>` : ""}
      <div class="row"><span>소모 스태미너</span><b class="${lack ? "warn" : ""}">${s.stamina} (보유 ${P.stamina})</b></div>
      <div class="row"><span>보상</span><b>EXP ${fmt(s.exp)} · 🪙 ${fmt(s.gold)}</b></div>
      ${s.unitDrop && s.unitDrop.units ? `<div class="row"><span>출현 적 캐릭터</span><b>${s.unitDrop.units.map((id) => esc((M.units[id] || {}).name || id)).join(" · ")}</b></div>
      <div class="row"><span>적 캐릭터 드랍</span><b>${Math.round((s.unitDrop.chance || 0) * 100)}% (1종)</b></div>` : ""}
      ${drops}
    </div>
    <div class="btns">
      <button class="btn" data-x="no">취소</button>
      <button class="btn" data-x="party">팀 편성</button>
      <button class="btn primary" data-x="yes" ${lack ? "disabled" : ""}>입장</button>
    </div>
    ${lack ? `<p class="foot-note" style="text-align:center">스태미너가 부족합니다. 마법석 1개로 전체 회복할 수 있습니다.</p>` : ""}`);
  $$("#modal-root [data-x]").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.x === "no") { closeModal(); return; }
    if (b.dataset.x === "party") { closeModal(); go("party"); return; }
    if (b.dataset.x === "yes") { closeModal(); enterStage(id); }
  }));
  if (lack) {
    $("#modal-root .sheet").insertAdjacentHTML("beforeend",
      `<div class="btns" style="margin-top:6px"><button class="btn primary" id="m-refill">💎1 스태미너 전체 회복</button></div>`);
    const rb = $("#m-refill");
    if (rb) rb.addEventListener("click", async () => {
      try {
        const r = await api("stamina/refill", { method: "POST", body: "{}" });
        applyProfile(r.profile);
        closeModal();
        confirmStage(id);
      } catch (e) { toast(e.message); }
    });
  }
}

async function enterStage(id) {
  const btn = null;
  try {
    const r = await api("stage/enter", { method: "POST", body: JSON.stringify({ stageId: id }) });
    applyProfile(r.profile);
    startBattle(r);
  } catch (e) {
    const d = e.data || {};
    if (d.needStamina) {
      openModal(`<h3>스태미너 부족</h3><div class="sub">현재 ${d.stamina}/${d.staminaMax} · 다음 회복 ${mmss(d.nextRegenIn || 0)}</div>
        <div class="btns"><button class="btn" data-x="no">닫기</button>
        <button class="btn primary" data-x="yes">💎1 전체 회복</button></div>`);
      $$("#modal-root [data-x]").forEach((b) => b.addEventListener("click", async () => {
        closeModal();
        if (b.dataset.x !== "yes") return;
        try {
          const r2 = await api("stamina/refill", { method: "POST", body: "{}" });
          applyProfile(r2.profile);
          enterStage(id);
        } catch (e2) { toast(e2.message); }
      }));
    } else if (d.needSlots) {
      askExpandSlots("몬스터 박스가 가득 찼습니다.<br>던전에 입장하려면 슬롯을 확장하세요.");
    } else if (d.locked) {
      openModal(`<h3>잠긴 스테이지</h3>
        <div class="sub">아직 입장할 수 없습니다</div>
        <div class="locked-note"><span class="lk-ico">🔒</span><p>${esc(e.message)}</p></div>
        <div class="btns"><button class="btn primary" data-x="ok">알겠어요</button></div>`);
      const lb = $("#modal-root [data-x=ok]");
      if (lb) lb.addEventListener("click", closeModal);
    } else {
      toast(e.message);
    }
  }
}

/* ============================================================
   전투
   ============================================================ */
const COMBO_STEP = 0.25;        // 콤보 1단계마다 공격력 +25%
const ALL_ATTACK_MIN = 5;       // 한 번에 5개 이상 해소하면 전체 공격
const MAX_CHAIN = 80;           // 연쇄 무한 루프 방지 상한
const B = {
  active: false, over: false, busy: false, stage: null,
  waves: [], wi: 0, enemies: [], target: 0,
  turns: 0, teamHp: 0, teamMax: 0, maxCombo: 0, orbs: 0, dmg: 0,
  units: [], drag: null, moves: 0, moveStart: 0, raf: 0, resolving: false,
  leader: null, buffs: [], shield: null, token: null, moveMs: BASE_MOVE_MS,
  wavesCleared: 0, combo: 0, lockAt: 0, lastPath: null, shuffling: false,
  plan: { items: [] }, volley: [], pending: [], loot: { egg: 0, box: 0 }, lootFly: 0,
  skillUsed: false, turnStats: null, lsMult: 1, lsShield: 0, moveBonus: null, comboBonus: null,
};
let cells = [];
const boardEl = $("#board");
const fxEl = $("#fx-layer");
const stageEl = $("#stage");
const timerEl = $("#move-timer");

/* ---------- 판 ---------- */
function randAttr() {
  const r = Math.random() * 5.72;
  return ATTR_ORDER[Math.min(5, Math.floor(r))];
}
function makeOrb(attr, c, r) {
  const el = document.createElement("div");
  el.className = "orb";
  el.dataset.a = attr;
  el.style.setProperty("--c", c);
  el.style.setProperty("--r", r);
  el.innerHTML = `<div class="orb-in">${orbImg(attr)}</div>`;
  return { a: attr, el };
}
function layout() {
  for (let i = 0; i < cells.length; i++) {
    const o = cells[i];
    if (!o) continue;
    o.el.style.setProperty("--c", i % COLS);
    o.el.style.setProperty("--r", Math.floor(i / COLS));
  }
}
function wouldMatch(r, c, a) {
  if (c >= 2) {
    const x = cells[r * COLS + c - 1], y = cells[r * COLS + c - 2];
    if (x && y && x.a === a && y.a === a) return true;
  }
  if (r >= 2) {
    const x = cells[(r - 1) * COLS + c], y = cells[(r - 2) * COLS + c];
    if (x && y && x.a === a && y.a === a) return true;
  }
  return false;
}
function newBoard() {
  boardEl.innerHTML = "";
  cells = new Array(COLS * ROWS).fill(null);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      let a, guard = 0;
      do { a = randAttr(); guard++; } while (guard < 40 && wouldMatch(r, c, a));
      const o = makeOrb(a, c, r);
      cells[r * COLS + c] = o;
      boardEl.appendChild(o.el);
    }
  }
  ensurePlayable(true);
}
function findMatches() {
  const byAttr = {};
  const addRun = (idxs, attr) => {
    if (!byAttr[attr]) byAttr[attr] = new Set();
    idxs.forEach((i) => byAttr[attr].add(i));
  };
  for (let r = 0; r < ROWS; r++) {
    let start = 0;
    for (let c = 1; c <= COLS; c++) {
      const cur = c < COLS ? cells[r * COLS + c] : null;
      const prev = cells[r * COLS + c - 1];
      const same = cur && prev && cur.a === prev.a;
      if (!same) {
        const len = c - start;
        if (len >= 3 && prev) {
          const idxs = [];
          for (let k = start; k < c; k++) idxs.push(r * COLS + k);
          addRun(idxs, prev.a);
        }
        start = c;
      }
    }
  }
  for (let c = 0; c < COLS; c++) {
    let start = 0;
    for (let r = 1; r <= ROWS; r++) {
      const cur = r < ROWS ? cells[r * COLS + c] : null;
      const prev = cells[(r - 1) * COLS + c];
      const same = cur && prev && cur.a === prev.a;
      if (!same) {
        const len = r - start;
        if (len >= 3 && prev) {
          const idxs = [];
          for (let k = start; k < r; k++) idxs.push(k * COLS + c);
          addRun(idxs, prev.a);
        }
        start = r;
      }
    }
  }
  const groups = [];
  Object.entries(byAttr).forEach(([attr, set]) => {
    const visited = new Set();
    set.forEach((startIdx) => {
      if (visited.has(startIdx)) return;
      const comp = [];
      const queue = [startIdx];
      visited.add(startIdx);
      while (queue.length) {
        const cur = queue.shift();
        comp.push(cur);
        const r = Math.floor(cur / COLS), c = cur % COLS;
        const nb = [];
        if (r > 0) nb.push((r - 1) * COLS + c);
        if (r < ROWS - 1) nb.push((r + 1) * COLS + c);
        if (c > 0) nb.push(r * COLS + c - 1);
        if (c < COLS - 1) nb.push(r * COLS + c + 1);
        nb.forEach((ni) => {
          if (set.has(ni) && !visited.has(ni)) {
            visited.add(ni);
            queue.push(ni);
          }
        });
      }
      comp.sort((a, b) => a - b);
      groups.push({ a: attr, cells: comp });
    });
  });
  groups.sort((x, y) => x.cells[0] - y.cells[0]);
  return groups;
}

/* ---------- 매치 판정 보조 (드롭 재배치용) ---------- */
function boardAttrs() { return cells.map((o) => (o ? o.a : null)); }
function matchIn(attrs) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS - 2; c++) {
      const a = attrs[r * COLS + c];
      if (a && a === attrs[r * COLS + c + 1] && a === attrs[r * COLS + c + 2]) return true;
    }
  }
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS - 2; r++) {
      const a = attrs[r * COLS + c];
      if (a && a === attrs[(r + 1) * COLS + c] && a === attrs[(r + 2) * COLS + c]) return true;
    }
  }
  return false;
}
function findMove(attrs) {
  const A = attrs.slice();
  for (let i = 0; i < A.length; i++) {
    for (const j of [i + 1, i + COLS]) {
      if (j >= A.length) continue;
      if (j === i + 1 && i % COLS === COLS - 1) continue;
      const t = A[i]; A[i] = A[j]; A[j] = t;
      const ok = matchIn(A);
      const u = A[i]; A[i] = A[j]; A[j] = u;
      if (ok) return { a: i, b: j };
    }
  }
  return null;
}
function setOrbAttr(o, a) {
  if (!o || o.a === a) return;
  o.a = a;
  o.el.dataset.a = a;
  o.el.innerHTML = `<div class="orb-in">${orbImg(a)}</div>`;
}
function reshuffleBoard() {
  const list = cells.filter(Boolean);
  if (!list.length || B.shuffling) return;
  B.shuffling = true;
  try {
    for (let attempt = 0; attempt < 80; attempt++) {
      const attrs = list.map((o) => o.a);
      for (let i = attrs.length - 1; i > 0; i--) {
        const k = Math.floor(Math.random() * (i + 1));
        const t = attrs[i]; attrs[i] = attrs[k]; attrs[k] = t;
      }
      if (matchIn(attrs)) continue;
      if (!findMove(attrs)) continue;
      list.forEach((o, i) => setOrbAttr(o, attrs[i]));
      return;
    }
    // 마지막 수단: 보드를 새로 깐다 (기존 오브는 제거)
    newBoard();
  } finally {
    B.shuffling = false;
  }
}
/** 진행 중인 보드에 둘 수 있는 수가 없으면 재배치한다. */
function ensurePlayable(force) {
  if (!B.active || B.over || B.shuffling) return false;
  if (!cells.filter(Boolean).length) return false;
  if (!force && findMove(boardAttrs())) return false;
  if (force && findMove(boardAttrs()) && !matchIn(boardAttrs())) return false;
  reshuffleBoard();
  showMsg("드롭 재배치!");
  return true;
}

/* ---------- 배율 ---------- */
function affinity(a, d) {
  if (a === "heart") return 1;
  const row = M.aff[a] || {};
  return row[d] || 1;
}
function multTag(m) {
  if (m >= 1.99) return { t: `WEAK ${m}x`, cls: "weak" };
  if (m > 1.02) return { t: `${m}x`, cls: "plus" };
  if (m < 0.98) return { t: `RESIST ${m}x`, cls: "resist" };
  return { t: "", cls: "" };
}
function leaderAtk(attr) {
  const L = B.leader || {};
  return (L.atkAll || 1) * ((L.atkAttr || {})[attr] || 1);
}
function condMult(comboIdx, attrCount) {
  const L = B.leader || {};
  let m = 1;
  if (L.atkCombo && comboIdx >= L.atkCombo.min) m *= L.atkCombo.mult;
  if (L.atkAttrs && attrCount >= L.atkAttrs.min) m *= L.atkAttrs.mult;
  return m;
}
/* ---------- 리더스킬 조건 판정 ----------
   턴이 끝난 시점의 판 상태(콤보 수·동시 공격 속성·최대 연결 길이·속성별 매치 수·
   HP 비율·스킬 사용 여부)로 배율·피해 경감·고정 추가타를 한 번에 계산한다. */
function emptyTurnStats() {
  return { combos: 0, attrs: new Set(), heart: false, maxLink: {}, attrMatches: {},
           heartMax: 0, skillUsed: false };
}
function _bestTier(tiers, value, key) {
  let best = 0;
  (tiers || []).forEach((t) => { if (value >= t[key] && t.mult > best) best = t.mult; });
  return best;
}
function evalLeader(st) {
  const L = B.leader || {};
  const s = st || emptyTurnStats();
  const combos = s.combos || 0;
  const hpPct = B.teamMax ? B.teamHp / B.teamMax : 1;
  const res = { mult: 1, shield: 0, flat: 0, hit: 0 };
  const add = (m) => { if (m && m > 1.0001) { res.mult *= m; res.hit++; } };
  add(L.atkAll || 1);
  Object.values(L.atkAttr || {}).forEach(add);
  if (L.comboRamp) {
    const r = L.comboRamp;
    if (combos >= r.min) add(Math.min(r.cap, r.base + r.step * (combos - r.min)));
  }
  if (L.atkCombo && combos >= L.atkCombo.min) add(L.atkCombo.mult);
  if (L.atkAttrs) {
    const n = (s.attrs ? s.attrs.size : 0) + (L.atkAttrs.heart && s.heart ? 1 : 0);
    if (n >= L.atkAttrs.min) add(L.atkAttrs.mult);
  }
  (L.attrSets || []).forEach((v) => {
    const ok = (v.attrs || []).every((a) => (a === "heart" ? s.heart : (s.attrs && s.attrs.has(a))));
    if (!ok) return;
    add(v.mult);
    if (v.shield) res.shield = Math.max(res.shield, v.shield);
  });
  if (L.link) {
    const sizes = L.link.attr
      ? [(s.maxLink || {})[L.link.attr] || 0]
      : Object.values(s.maxLink || {});
    const best = sizes.length ? Math.max.apply(null, sizes) : 0;
    const m = _bestTier(L.link.tiers, best, "size");
    if (m) { add(m); if (L.flatAdd) res.flat += L.flatAdd; }
  } else if (L.flatAdd) {
    res.flat = Math.max(res.flat, L.flatAdd);
  }
  if (L.attrCombo) {
    const c = (s.attrMatches || {})[L.attrCombo.attr] || 0;
    const m = _bestTier(L.attrCombo.tiers, c, "min");
    if (m) add(m);
  }
  if (L.hpAbove && hpPct >= L.hpAbove.pct) {
    add(L.hpAbove.mult);
    if (L.hpAbove.shield) res.shield = Math.max(res.shield, L.hpAbove.shield);
  }
  if (L.hpBelow && hpPct <= L.hpBelow.pct) {
    add(L.hpBelow.mult);
    if (L.hpBelow.shield) res.shield = Math.max(res.shield, L.hpBelow.shield);
  }
  if (L.skillTurn && s.skillUsed) add(L.skillTurn.mult);
  if (L.shield && L.shield.pct) res.shield = Math.max(res.shield, L.shield.pct);
  return res;
}
function buffMult(attr) {
  return B.buffs.filter((b) => b.attr === attr || b.attr === "all")
    .reduce((s, b) => s * b.mult, 1);
}
function attrLabel(a) { return ATTR_KO[a] || "모든 속성"; }
function aliveUnits() { return B.units.filter((u) => u.alive); }
function comboMult(n) { return 1 + COMBO_STEP * (Math.max(1, n) - 1); }

/* ---------- 이펙트 ---------- */
function popup(text, color, x, y, size, tag) {
  const el = document.createElement("div");
  el.className = "pop" + (tag && tag.cls ? " " + tag.cls : "");
  el.innerHTML = esc(text) + (tag && tag.t ? `<i>${tag.t}</i>` : "");
  el.style.left = x + "%";
  el.style.top = y + "%";
  el.style.color = color;
  if (size) el.style.fontSize = size + "px";
  fxEl.appendChild(el);
  setTimeout(() => el.remove(), 950);
}
function showCombo(n) {
  const el = $("#combo-pop");
  if (el) {
    el.innerHTML = `<b>${n} COMBO</b><em>×${comboMult(n).toFixed(2)}</em>`;
    el.dataset.tier = n >= 5 ? "3" : n >= 3 ? "2" : "1";
    el.classList.remove("show");
    void el.offsetWidth;
    el.classList.add("show");
  }
  const meter = $("#combo-meter");
  if (meter) {
    meter.innerHTML = `<b>${n}</b> COMBO <em>×${comboMult(n).toFixed(2)}</em>`;
    meter.dataset.tier = n >= 5 ? "3" : n >= 3 ? "2" : "1";
    meter.classList.add("on");
  }
  B.combo = n;
}
function clearComboMeter() {
  B.combo = 0;
  const meter = $("#combo-meter");
  if (meter) { meter.classList.remove("on"); meter.innerHTML = ""; }
}
function showAllAttack() {
  const el = $("#all-attack");
  if (!el) return;
  el.innerHTML = `<b>ALL ATTACK</b><span>전체 공격!</span>`;
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");
  clearTimeout(showAllAttack._t);
  showAllAttack._t = setTimeout(() => el.classList.remove("show"), 950);
  boardEl.classList.add("all-flash");
  setTimeout(() => boardEl.classList.remove("all-flash"), 420);
}
function showMsg(text) {
  const el = $("#board-msg");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(showMsg._t);
  showMsg._t = setTimeout(() => el.classList.remove("show"), 1150);
}

/* ---------- 드롭 제거·낙하 ---------- */
async function popGroups(groups, waitMs = 240) {
  const dying = [];
  groups.forEach((g) => g.cells.forEach((i) => {
    const o = cells[i];
    if (!o) return;
    o.el.classList.add("pop");
    dying.push(o.el);
    cells[i] = null;
    B.orbs++;
  }));
  await sleep(waitMs);
  dying.forEach((el) => el.remove());
}
async function gravity() {
  for (let c = 0; c < COLS; c++) {
    const stack = [];
    for (let r = ROWS - 1; r >= 0; r--) {
      const o = cells[r * COLS + c];
      if (o) stack.push(o);
    }
    for (let r = ROWS - 1, i = 0; r >= 0; r--, i++) cells[r * COLS + c] = stack[i] || null;
  }
  for (let c = 0; c < COLS; c++) {
    let missing = 0;
    for (let r = 0; r < ROWS; r++) {
      if (!cells[r * COLS + c]) missing++; else break;
    }
    for (let k = 0; k < missing; k++) {
      const o = makeOrb(randAttr(), c, -(missing - k));
      o.el.classList.add("fall");
      boardEl.appendChild(o.el);
      cells[k * COLS + c] = o;
    }
  }
  void boardEl.offsetHeight;
  cells.forEach((o) => { if (o) o.el.classList.add("fall"); });
  layout();
  await sleep(180);
  cells.forEach((o) => { if (o) o.el.classList.remove("fall"); });
}

/* ---------- 적 ---------- */
function makeEnemies(wave) {
  const w = wave || {};
  const list = (Array.isArray(w.enemies) && w.enemies.length)
    ? w.enemies
    : [{ name: w.name || "적", title: w.title || "", attr: w.attr || "fire",
         hp: w.hp || 1, atk: w.atk || 0, every: w.every || 4 }];
  return list.map((e, i) => {
    const d = e.unit ? M.units[e.unit] : null;
    const hp = Math.max(1, Math.round(e.hp || 1));
    const every = Math.max(1, Math.round(e.every || 4));
    return {
      idx: i, unit: e.unit || null, art: (d && d.art) || "",
      name: e.name || (d && d.name) || "적", title: e.title || "",
      attr: e.attr || (d && d.attr) || w.attr || "fire",
      hp, maxHp: hp, atk: Math.max(0, Math.round(e.atk || 0)),
      def: Math.max(0, Math.round(e.def || 0)),
      tint: (d && d.tint) || e.tint || 0,
      rage: e.rage || 0, rageN: 0, heal: e.heal || 0,
      every, turnLeft: every, alive: true, pre: !!e.pre,
    };
  });
}
function aliveEnemies() { return B.enemies.filter((e) => !!e.alive); }
function targetIdx() {
  const cur = B.enemies[B.target];
  if (cur && cur.alive) return cur.idx;
  const a = aliveEnemies();
  return a.length ? a[0].idx : -1;
}
function targetEnemy() {
  const i = targetIdx();
  return i < 0 ? null : B.enemies[i];
}
function setTarget(i) {
  if (!B.active || B.over) return;
  const e = B.enemies[i];
  if (!e || !e.alive) return;
  if (B.target === i) return;
  B.target = i;
  paintEnemies();
  updateBattleHud();
  const card = $(`#enemy-row .efoe[data-e="${i}"]`);
  if (card) { card.classList.add("tgt-pop"); setTimeout(() => card.classList.remove("tgt-pop"), 320); }
  showMsg(`${e.name} · 집중 공격`);
}
function buildEnemyRow() {
  const row = $("#enemy-row");
  if (!row) return;
  row.classList.toggle("solo", B.enemies.length <= 1);
  row.dataset.n = String(B.enemies.length);
  row.innerHTML = B.enemies.map((e, i) => `
    <button class="efoe" data-e="${i}" data-a="${e.attr}" data-pre="${e.pre ? 1 : 0}" style="--ac:${ATTR_HEX[e.attr]}">
      <span class="ef-art">
        ${e.art ? `<img src="${e.art}" alt="${esc(e.name)}" style="${tintCss(e)}">` : ""}
        <span class="ef-sil"></span>
        <span class="ef-ring"></span>
        <span class="ef-preatk">선제</span>
      </span>
      <span class="ef-top">
        <i class="ef-attr">${ATTR_KO[e.attr]}</i>
        ${e.def ? `<i class="ef-def">DEF ${fmt(e.def)}</i>` : ""}
        ${e.rage ? '<i class="ef-rage">광폭</i>' : ""}
        <i class="ef-mark">🎯</i>
      </span>
      <b class="ef-name">${esc(e.name)}</b>
      <span class="ef-hp"><i></i></span>
      <span class="ef-foot"><em class="ef-num"></em><span class="ef-turn"><b></b>턴</span></span>
    </button>`).join("");
  $$("#enemy-row .efoe").forEach((b) => {
    b.addEventListener("click", () => setTarget(Number(b.dataset.e)));
  });
  paintEnemies();
}
function paintEnemies() {
  B.enemies.forEach((e, i) => {
    const card = $(`#enemy-row .efoe[data-e="${i}"]`);
    if (!card) return;
    const pct = Math.max(0, (e.hp / e.maxHp) * 100);
    const bar = card.querySelector(".ef-hp i");
    if (bar) bar.style.width = pct + "%";
    const num = card.querySelector(".ef-num");
    if (num) num.textContent = `${fmt(e.hp)} / ${fmt(e.maxHp)}`;
    const turn = card.querySelector(".ef-turn b");
    if (turn) turn.textContent = e.alive ? Math.max(1, e.turnLeft) : "-";
    card.classList.toggle("tgt", e.alive && i === targetIdx());
    card.classList.toggle("dead", !e.alive);
    card.classList.toggle("urgent", e.alive && e.turnLeft <= 1);
  });
}
function enemyAnchor(i) {
  const card = $(`#enemy-row .efoe[data-e="${i}"]`);
  const st = stageEl.getBoundingClientRect();
  if (!card || !st.width || !st.height) return { x: 50, y: 52 };
  const r = card.getBoundingClientRect();
  return {
    x: Math.min(94, Math.max(6, ((r.left + r.width / 2 - st.left) / st.width) * 100)),
    y: Math.min(92, Math.max(8, ((r.top + r.height * 0.42 - st.top) / st.height) * 100)),
  };
}
function killEnemy(e) {
  if (!e || !e.alive) return;
  e.alive = false;
  e.hp = 0;
  if (B.target === e.idx) {
    const nxt = B.enemies.find((x) => x.alive);
    if (nxt) B.target = nxt.idx;
  }
  const card = $(`#enemy-row .efoe[data-e="${e.idx}"]`);
  if (card) {
    card.classList.add("dying");
    setTimeout(() => card.classList.remove("dying"), 480);
  }
  collectDropsFor(e);
  paintEnemies();
}
/** 한 적에게 피해를 넣고 결과를 표시한다. (방어력 차감 후 최소 1) */
function hitEnemy(e, amount, attr, tag, extra) {
  if (!e || !e.alive) return 0;
  const dmg = Math.max(1, Math.round(amount));
  e.hp = Math.max(0, e.hp - dmg);
  B.dmg += dmg;
  const an = enemyAnchor(e.idx);
  const card = $(`#enemy-row .efoe[data-e="${e.idx}"]`);
  if (card) {
    card.classList.remove("hurt");
    void card.offsetWidth;
    card.classList.add("hurt");
    if (extra && extra.raw && extra.def) {
      const guard = document.createElement("span");
      guard.className = "ef-guard";
      guard.textContent = `-${fmt(extra.def)}`;
      card.appendChild(guard);
      setTimeout(() => guard.remove(), 620);
    }
  }
  popup(fmt(dmg), ATTR_HEX[attr] || "#fff", an.x, an.y, B.enemies.length > 1 ? 18 : 24, tag);
  if (e.hp <= 0) killEnemy(e);
  return dmg;
}

/* ---------- 매치 → 누적 → 일제 발사 ---------- */
function orbMult(n) { return 1 + 0.25 * (Math.max(3, n) - 3); }   // 같은 속성 n개 연결
function hasTwin(u) { return !!(u && u.passive && u.passive.k === "twin"); }
function skillBoost(u) { return (u && u.passive && u.passive.k === "skill") ? (u.passive.mult || 1.12) : 1; }
function healBoost(u) { return (u && u.passive && u.passive.k === "heal") ? (u.passive.mult || 1.2) : 1; }

function cardAnchor(i) {
  const card = $$("#party-row .pcard")[i];
  const st = stageEl.getBoundingClientRect();
  if (!card || !st.width) return { x: 50, y: 100 };
  const r = card.getBoundingClientRect();
  return {
    x: Math.min(96, Math.max(4, ((r.left + r.width / 2 - st.left) / st.width) * 100)),
    y: Math.min(104, Math.max(96, ((r.top + r.height / 2 - st.top) / st.height) * 100)),
  };
}
function addCardDmg(i, amount) {
  if (!B.pending) B.pending = [];
  B.pending[i] = (B.pending[i] || 0) + amount;
  const card = $$("#party-row .pcard")[i];
  const el = card && card.querySelector(".pc-dmg");
  if (el) {
    el.textContent = "+" + fmt(B.pending[i]);
    el.classList.add("on");
    el.classList.remove("pulse");
    void el.offsetWidth;
    el.classList.add("pulse");
  }
}
function resetCardDmg() {
  B.pending = B.units.map(() => 0);
  $$("#party-row .pcard").forEach((card) => {
    const el = card.querySelector(".pc-dmg");
    if (el) { el.textContent = ""; el.classList.remove("on", "pulse"); }
  });
}
function twoTargets() {
  const t = targetEnemy();
  const list = aliveEnemies();
  if (!list.length) return [];
  const first = t || list[0];
  const second = list.find((e) => e.idx !== first.idx);
  return second ? [first.idx, second.idx] : [first.idx];
}

/** 콤보 1단계의 매치들을 "기본 피해"로 바꿔 모은다. (콤보·리더 배율은 연쇄가 끝난 뒤 한 번에)**/
function planDamage(groups, comboIdx) {
  let healBase = 0, allHit = false, strong = 0;

  groups.forEach((g) => {
    const n = g.cells.length;
    const om = orbMult(n);
    if (g.a === "heart") {
      const base = B.units.reduce((s, u) => s + (u.alive ? (u.recEff || u.rec) * healBoost(u) : 0), 0);
      healBase += base * om * 0.85;
      return;
    }
    const all5 = n >= 5;
    const twin4 = n === 4;
    if (all5) allHit = true;
    if (twin4) strong++;
    B.units.forEach((u, ui) => {
      if (!u.alive || u.attr !== g.a) return;
      let amt = u.atkEff * om * buffMult(g.a) * 1.35;
      let targets = [];
      let twin = false;
      if (all5) {
        targets = aliveEnemies().map((e) => e.idx);
      } else if (twin4 && hasTwin(u)) {
        amt *= 1.5;
        twin = true;
        targets = twoTargets();
      } else {
        const t = targetEnemy();
        targets = t ? [t.idx] : [];
      }
      if (!targets.length) return;
      B.volley.push({ u: ui, attr: g.a, base: amt, amount: amt, targets, all: all5, twin });
    });
  });
  return { healBase, allHit, strong };
}

function projLaunch(from, to, attr, kind) {
  const r = stageEl.getBoundingClientRect();
  const dx = ((to.x - from.x) / 100) * r.width;
  const dy = ((to.y - from.y) / 100) * r.height;
  const el = document.createElement("div");
  el.className = "proj" + (kind ? " " + kind : "");
  el.style.setProperty("--ac", ATTR_HEX[attr] || "#fff");
  el.style.left = from.x + "%";
  el.style.top = from.y + "%";
  fxEl.appendChild(el);
  void el.offsetWidth;
  el.style.transform = `translate(${dx}px, ${dy}px)`;
  return new Promise((res) => {
    setTimeout(() => { el.classList.add("burst"); res(el); }, 250);
  });
}
const sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));

/** 연쇄가 끝난 뒤, 쌓인 공격력을 파티원별 투사체로 적에게 발사한다. */
async function fireVolley(entries) {
  const list = entries || [];
  if (!list.length) { resetCardDmg(); return; }
  showMsg("공격 발사!");
  for (const v of list) {
    const u = B.units[v.u];
    if (!u || !u.alive) continue;
    const from = cardAnchor(v.u);
    const card = $$("#party-row .pcard")[v.u];
    if (card) { card.classList.add("firing"); setTimeout(() => card.classList.remove("firing"), 260); }
    for (const ti of v.targets) {
      const en = B.enemies[ti];
      if (!en || !en.alive) continue;
      const an = enemyAnchor(ti);
      const aff = affinity(v.attr, en.attr);
      const raw = v.amount * aff;
      const dmg = Math.max(1, Math.round(raw - (en.def || 0)));
      const tag = multTag(aff);
      if (v.all) tag.t = tag.t ? `${tag.t} · 전체` : "전체공격";
      if (v.twin) tag.t = tag.t ? `${tag.t} · 강타` : "강타";
      const el = await projLaunch(from, an, v.attr, v.all ? "all" : (v.twin ? "twin" : ""));
      hitEnemy(en, dmg, v.attr, tag, { raw, def: en.def || 0 });
      setTimeout(() => el.remove(), 260);
      await sleep2(60);
    }
    await sleep2(50);
  }
  resetCardDmg();
  updateBattleHud();
}

function applyHeal(total) {
  if (!(total > 0) || B.teamHp <= 0) return 0;
  const before = B.teamHp;
  B.teamHp = Math.min(B.teamMax, B.teamHp + total);
  const got = Math.round(B.teamHp - before);
  if (got > 0) {
    popup("+" + fmt(got), "#7dffb0", 50, 66, 19, { cls: "plus", t: "회복" });
    const bar = $("#team-fill");
    if (bar) { bar.classList.add("healed"); setTimeout(() => bar.classList.remove("healed"), 420); }
  }
  updateBattleHud();
  return got;
}

function showStrong(n) {
  const el = $("#all-attack");
  if (!el) return;
  el.innerHTML = `<b>강타!</b><span>4개 연결 · 1.5배</span>`;
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");
  clearTimeout(showStrong._t);
  showStrong._t = setTimeout(() => { el.classList.remove("show"); }, 850);
}

/** 연쇄가 끊길 때까지 매치 → 누적 → 낙하 → 재판정을 반복한다. */
async function resolveBoard() {
  let combo = 0, guard = 0, healBase = 0, anyAll = false;
  const matched = new Set();
  const st = emptyTurnStats();
  st.skillUsed = !!B.skillUsed;
  B.volley = [];
  B.pending = B.units.map(() => 0);
  while (guard++ < MAX_CHAIN) {
    const groups = findMatches();
    if (!groups.length) break;
    groups.forEach((g) => { if (g.a !== "heart") matched.add(g.a); });
    for (const g of groups) {
      combo++;
      showCombo(combo);
      const n = g.cells.length;
      if (g.a === "heart") {
        st.heart = true;
        st.heartMax = Math.max(st.heartMax, n);
      } else {
        st.attrs.add(g.a);
        st.attrMatches[g.a] = (st.attrMatches[g.a] || 0) + 1;
        st.maxLink[g.a] = Math.max(st.maxLink[g.a] || 0, n);
      }
      st.combos = combo;
      const plan = planDamage([g], combo);
      healBase += plan.healBase;
      if (plan.allHit && !anyAll) { anyAll = true; showAllAttack(); }
      else if (plan.strong) showStrong(plan.strong);
      await popGroups([g], groups.length > 1 ? 150 : 220);
    }
    await gravity();
    await sleep(30);
  }
  if (combo > 0) {
    const L = B.leader || {};
    const bonus = (B.comboBonus && B.comboBonus.turns > 0) ? B.comboBonus.n : 0;
    st.combos = combo + bonus + (L.comboAdd || 0);
    const ls = evalLeader(st);
    const cm = comboMult(st.combos);
    const mult = cm * ls.mult;
    B.turnStats = st;
    B.lsMult = ls.mult;
    B.lsShield = ls.shield || 0;
    const heal = healBase * cm * (L.rec || 1);
    await sleep(110);
    if (ls.mult > 1.001) showLeaderBurst(ls);
    B.volley.forEach((v) => { v.amount = v.base * mult; addCardDmg(v.u, v.amount); });
    if (heal > 0) applyHeal(heal);
    await fireVolley(B.volley);
    if (ls.flat > 0) await flatStrike(ls.flat);
    chargeTurn(matched);
    if (B.volley.some((v) => v.all)) showAllAttackDone();
  }
  if (combo > B.maxCombo) B.maxCombo = combo;
  B.volley = [];
  B.pending = B.units.map(() => 0);
  setTimeout(clearComboMeter, combo > 0 ? 1500 : 0);
  updateBattleHud();
  return combo;
}
function showAllAttackDone() { /* 전체공격 배지 유지용 */ }

/** 리더스킬 발동 배율을 화면에 크게 보여준다. */
function showLeaderBurst(ls) {
  const el = $("#ls-burst");
  if (!el) return;
  const name = (B.leader || {}).name || "";
  el.innerHTML = `<b>LS ×${ls.mult.toFixed(2)}</b><span>${esc(name)}</span>`;
  el.classList.remove("show");
  void el.offsetWidth;
  el.classList.add("show");
  clearTimeout(showLeaderBurst._t);
  showLeaderBurst._t = setTimeout(() => el.classList.remove("show"), 1150);
}

/** 리더스킬 고정 추가타 — 방어력을 무시한 고정 피해. */
async function flatStrike(dmg) {
  const list = aliveEnemies();
  if (!list.length) return;
  showMsg(`리더스킬 고정 데미지 ${fmt(dmg)}`);
  for (const e of list) {
    if (!e.alive) continue;
    const an = enemyAnchor(e.idx);
    popup(fmt(dmg), "#ffe08a", an.x, an.y, 20, { cls: "plus", t: "고정" });
    hitEnemy(e, dmg, "light", { t: "고정", cls: "plus" });
    await sleep(90);
  }
}

/** 스킬 게이지는 '콤보가 난 턴'마다 1, 자기 속성 매치면 +1. */
function chargeTurn(matched) {
  const set = matched || new Set();
  B.units.forEach((u) => {
    if (!u.alive) return;
    let inc = 1;
    if (set.has(u.attr)) inc += 1;
    u.gauge = Math.min(u.cd, (u.gauge || 0) + inc);
  });
  updateBattleHud();
}

/* ---------- 입력 ---------- */
function cellFromPoint(x, y) {
  const rect = boardEl.getBoundingClientRect();
  if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return -1;
  const c = Math.floor(((x - rect.left) / rect.width) * COLS);
  const r = Math.floor(((y - rect.top) / rect.height) * ROWS);
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return -1;
  return r * COLS + c;
}
function swapCells(a, b) {
  const t = cells[a]; cells[a] = cells[b]; cells[b] = t;
  layout();
}
function revertDrag(path) {
  if (!path || path.length < 2) return;
  for (let k = path.length - 1; k > 0; k--) {
    const a = path[k], b = path[k - 1];
    const oa = cells[a], ob = cells[b];
    if (!oa || !ob) continue;
    cells[a] = ob;
    cells[b] = oa;
  }
  layout();
}
function clearSelection() {
  cells.forEach((o) => { if (o) o.el.classList.remove("sel"); });
}
function cancelDrag() {
  if (!B.drag) return;
  revertDrag(B.drag.path);
  B.drag = null;
  clearSelection();
  stopMoveTimer();
}
function onDown(e) {
  if (!B.active || B.over || B.busy || B.resolving) return;
  if (e.button > 0) return;
  const idx = cellFromPoint(e.clientX, e.clientY);
  if (idx < 0 || !cells[idx]) return;
  e.preventDefault();
  cancelDrag();
  B.drag = { idx, obj: cells[idx], moves: 0, pid: e.pointerId, path: [idx] };
  B.moves = 0;
  cells[idx].el.classList.add("sel");
  try { boardEl.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
}
function onMove(e) {
  if (!B.drag) return;
  if (!B.active || B.over || B.busy) { cancelDrag(); return; }
  if (e.pointerId != null && B.drag.pid != null && e.pointerId !== B.drag.pid) return;
  e.preventDefault();
  const target = cellFromPoint(e.clientX, e.clientY);
  if (target < 0 || target === B.drag.idx) return;
  let r0 = Math.floor(B.drag.idx / COLS), c0 = B.drag.idx % COLS;
  const r1 = Math.floor(target / COLS), c1 = target % COLS;
  let guard = 0;
  while ((r0 !== r1 || c0 !== c1) && guard++ < 12) {
    const dr = Math.sign(r1 - r0), dc = Math.sign(c1 - c0);
    r0 += dr; c0 += dc;
    const ni = r0 * COLS + c0;
    swapCells(B.drag.idx, ni);
    B.drag.idx = ni;
    B.drag.moves++;
    B.moves++;
    if (B.drag.path.length < 32) B.drag.path.push(ni);
  }
  if (B.drag.moves > 0 && !B.moveStart) startMoveTimer();
}
function startMoveTimer() {
  B.moveStart = performance.now();
  const bar = timerEl.querySelector("i");
  timerEl.classList.add("on");
  const tick = () => {
    if (!B.moveStart) return;
    const t = (performance.now() - B.moveStart) / B.moveMs;
    bar.style.transform = `scaleX(${Math.max(0, 1 - t)})`;
    if (t >= 0.995) { finishMove(true, B.drag && B.drag.path); return; }
    B.raf = requestAnimationFrame(tick);
  };
  tick();
}
function stopMoveTimer() {
  B.moveStart = 0;
  cancelAnimationFrame(B.raf);
  timerEl.classList.remove("on");
  const bar = timerEl.querySelector("i");
  if (bar) bar.style.transform = "scaleX(1)";
}
function onUp(e, cancelled) {
  if (!B.drag) return;
  const d = B.drag;
  const moved = d.moves > 0;
  const path = (d.path || []).slice();
  try {
    if (e && e.pointerId != null && boardEl.hasPointerCapture && boardEl.hasPointerCapture(e.pointerId)) {
      boardEl.releasePointerCapture(e.pointerId);
    }
  } catch (err) { /* noop */ }
  B.drag = null;
  clearSelection();
  stopMoveTimer();
  if (!moved) return;
  if (cancelled) { revertDrag(path); return; }
  finishMove(false, path);
}
async function finishMove(timeout, path) {
  if (!B.active || B.over || B.resolving) return;
  B.resolving = true;
  B.drag = null;
  clearSelection();
  stopMoveTimer();
  let combo = 0;
  try {
    B.busy = true;
    B.lockAt = Date.now();
    combo = await resolveBoard();
    if (!aliveEnemies().length) {
      await afterWaveDown();
    } else {
      if (combo === 0) {
        revertDrag(path);
        showMsg("매치 실패");
      }
      await endTurn();
    }
  } catch (err) {
    console.error("[battle] resolve failed", err);
    revertDrag(path);
    showMsg("전투 처리 오류 — 한 번 더 시도해 주세요");
  } finally {
    B.busy = false;
    B.resolving = false;
    B.lockAt = 0;
    updateBattleHud();
    ensurePlayable();
  }
}

/* ---------- 턴 ---------- */
async function endTurn() {
  B.turns++;
  /* 직전에 깎은 판의 조건으로 리더스킬 방어(피해 경감)를 판정한다 — 이어지는 적 공격에 적용. */
  B.lsShield = B.leader ? (evalLeader(B.turnStats).shield || 0) : 0;
  const alive = aliveEnemies();
  const attackers = [];
  alive.forEach((e) => {
    e.turnLeft--;
    if (e.turnLeft <= 0) attackers.push(e);
  });
  paintEnemies();
  for (const e of attackers) {
    if (!B.active || B.over) return;
    await enemyAttack(e);
    if (B.teamHp <= 0) return;
  }
  aliveEnemies().forEach((e) => {
    if (e.heal && e.alive && e.hp < e.maxHp) {
      e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * e.heal));
    }
  });
  paintEnemies();
  B.buffs = B.buffs.map((b) => ({ ...b, turns: b.turns - 1 })).filter((b) => b.turns > 0);
  if (B.shield) {
    B.shield.turns--;
    if (B.shield.turns <= 0) B.shield = null;
  }
  if (B.moveBonus) {
    B.moveBonus.turns--;
    if (B.moveBonus.turns <= 0) {
      B.moveBonus = null;
      B.moveMs = BASE_MOVE_MS + ((B.leader || {}).moveBonus || 0) * 1000;
    }
  }
  if (B.comboBonus) {
    B.comboBonus.turns--;
    if (B.comboBonus.turns <= 0) B.comboBonus = null;
  }
  B.skillUsed = false;
  updateBattleHud();
}
async function enemyAttack(e, pre) {
  if (!e || !e.alive) return;
  let dmg = Math.round(e.atk * (0.9 + Math.random() * 0.25) * (1 + (e.rage || 0) * (e.rageN || 0)));
  const red = 1 - (1 - (B.shield ? B.shield.pct : 0)) * (1 - (B.lsShield || 0));
  if (red > 0) dmg = Math.max(1, Math.round(dmg * (1 - red)));
  B.teamHp = Math.max(0, B.teamHp - dmg);
  if (!pre) { e.turnLeft = e.every; e.rageN = (e.rageN || 0) + 1; }
  stageEl.classList.add("hit");
  const flash = document.createElement("div");
  flash.className = "hit-flash";
  flash.style.opacity = "1";
  fxEl.appendChild(flash);
  const an = enemyAnchor(e.idx);
  popup("-" + fmt(dmg), "#ff5b7a", an.x, Math.min(86, an.y + 12), 20);
  paintEnemies();
  updateBattleHud();
  await sleep(320);
  stageEl.classList.remove("hit");
  flash.remove();
  if (B.teamHp <= 0) { defeat(); return; }
  showMsg(`${e.name}의 공격! ${fmt(dmg)} 피해`);
}

/* ---------- 액티브 스킬 ---------- */
function skillTargets(tgt) {
  return tgt ? [tgt] : aliveEnemies();
}
async function useSkill(i) {
  if (!B.active || B.over || B.busy || B.resolving) return;
  const u = B.units[i];
  if (!u || !u.alive || u.gauge < u.cd) return;
  B.busy = true;
  B.lockAt = Date.now();
  try {
    u.gauge = 0;
    updateBattleHud();
    const skill = u.skill;
    const effects = skill.effects || [];
    const single = effects.some((fx) => fx.k === "nuke" || fx.k === "delay");
    const tgt = targetEnemy();
    const banner = document.createElement("div");
    banner.className = "skill-banner";
    banner.innerHTML = `<b>${esc(skill.name)}</b><span>${esc(u.name)} · ${esc(skill.desc || "")}${
      single && tgt ? ` → <em>${esc(tgt.name)}</em>` : ""}</span>`;
    fxEl.appendChild(banner);
    setTimeout(() => banner.remove(), 1100);
    const card = $$(".pcard")[i];
    if (card) { card.classList.add("acting"); setTimeout(() => card.classList.remove("acting"), 320); }

    for (const fx of effects) {
      if (fx.k === "nuke") {
        const hits = fx.all ? aliveEnemies() : skillTargets(targetEnemy());
        if (fx.all) showAllAttack();
        hits.forEach((e) => {
          const aff = affinity(fx.attr, e.attr);
          const raw = u.atkEff * fx.hits * aff * buffMult(fx.attr) * skillBoost(u) * 1.35;
          const tag = multTag(aff);
          if (fx.all) tag.t = tag.t ? `${tag.t} · 전체` : "전체공격";
          hitEnemy(e, Math.max(1, raw - (e.def || 0)), fx.attr, tag, { raw, def: e.def || 0 });
        });
      } else if (fx.k === "heal") {
        applyHeal(Math.round(B.teamMax * fx.pct * ((B.leader || {}).rec || 1)));
        await sleep(140);
      } else if (fx.k === "shield") {
        B.shield = { pct: fx.pct, turns: fx.turns };
        showMsg(`피해 ${Math.round(fx.pct * 100)}% 경감 (${fx.turns}턴)`);
      } else if (fx.k === "enhance") {
        B.buffs.push({ attr: fx.attr, mult: fx.mult, turns: fx.turns });
        showMsg(`${attrLabel(fx.attr)} 공격력 ${fx.mult}배 (${fx.turns}턴)`);
      } else if (fx.k === "delay") {
        const list = fx.all ? aliveEnemies() : (targetEnemy() ? [targetEnemy()] : []);
        if (!list.length) {
          showMsg("지연시킬 적이 없습니다");
        } else {
          list.forEach((t) => { t.turnLeft += fx.turns; });
          paintEnemies();
          showMsg(fx.all
            ? `적 전체의 공격 ${fx.turns}턴 지연`
            : `${list[0].name}의 공격 ${fx.turns}턴 지연`);
        }
        await sleep(160);
      } else if (fx.k === "convert" || fx.k === "make") {
        const from = fx.k === "convert" ? (fx.from || []) : null;
        const to = fx.k === "convert" ? fx.to : fx.attr;
        const pool = [];
        cells.forEach((o, idx) => {
          if (!o) return;
          if (from ? from.includes(o.a) : o.a !== to) pool.push(idx);
        });
        const want = fx.all ? pool.length : Math.min(fx.count || 0, pool.length);
        for (let k = 0; k < want && pool.length; k++) {
          const pick = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
          const old = cells[pick];
          if (old) old.el.classList.add("pop");
          const o = makeOrb(to, pick % COLS, Math.floor(pick / COLS));
          cells[pick] = o;
          boardEl.appendChild(o.el);
          if (old) setTimeout(() => old.el.remove(), 280);
        }
        await sleep(230);
      } else if (fx.k === "board") {
        /* 판 전체 변환(진) — 지정한 색을 고르게 깔어 판을 새로 짠다. */
        const colors = (fx.colors && fx.colors.length) ? fx.colors : ["fire"];
        const idxs = [];
        cells.forEach((o, i) => { if (o) idxs.push(i); });
        for (let k = idxs.length - 1; k > 0; k--) {
          const j = Math.floor(Math.random() * (k + 1));
          const t = idxs[k]; idxs[k] = idxs[j]; idxs[j] = t;
        }
        idxs.forEach((idx, k) => {
          const to = colors[k % colors.length];
          const old = cells[idx];
          if (old) old.el.classList.add("pop");
          const o = makeOrb(to, idx % COLS, Math.floor(idx / COLS));
          cells[idx] = o;
          boardEl.appendChild(o.el);
          if (old) setTimeout(() => old.el.remove(), 300);
        });
        boardEl.classList.add("all-flash");
        setTimeout(() => boardEl.classList.remove("all-flash"), 420);
        showMsg("판 전체 변환!");
        await sleep(360);
      } else if (fx.k === "gravity") {
        /* 그라비티 — 적 "현재 HP"의 일정 비율을 깎는다(방어 무시). */
        const list = fx.all === false ? skillTargets(targetEnemy()) : aliveEnemies();
        list.forEach((e) => {
          if (!e.alive) return;
          const dmg = Math.max(1, Math.round(e.hp * fx.pct));
          const an = enemyAnchor(e.idx);
          popup(fmt(dmg), "#ff9ad4", an.x, an.y, 20, { t: "비율" });
          hitEnemy(e, dmg, e.attr, { t: "비율" });
        });
        showMsg(`적 현재 HP ${Math.round(fx.pct * 100)}% 피해`);
        await sleep(180);
      } else if (fx.k === "fixed") {
        /* 고정 데미지 — 방어력을 무시한 정해진 피해. */
        const list = fx.all === false ? skillTargets(targetEnemy()) : aliveEnemies();
        list.forEach((e) => {
          if (!e.alive) return;
          const an = enemyAnchor(e.idx);
          popup(fmt(fx.dmg), "#ffe08a", an.x, an.y, 20, { cls: "plus", t: "고정" });
          hitEnemy(e, fx.dmg, e.attr, { t: "고정", cls: "plus" });
        });
        showMsg(`고정 데미지 ${fmt(fx.dmg)}`);
        await sleep(180);
      } else if (fx.k === "moveUp") {
        B.moveBonus = { sec: fx.sec, turns: fx.turns };
        B.moveMs = BASE_MOVE_MS + (((B.leader || {}).moveBonus) || 0) * 1000 + fx.sec * 1000;
        showMsg(`드롭 조작시간 +${fx.sec}초 (${fx.turns}턴)`);
        await sleep(140);
      } else if (fx.k === "comboUp") {
        B.comboBonus = { n: fx.n, turns: fx.turns };
        showMsg(`+${fx.n} 콤보 (${fx.turns}턴)`);
        await sleep(140);
      }
    }
    updateBattleHud();
    await sleep(160);
    B.skillUsed = true;      // '스킬 사용 턴 공격력 상승' 리더스킬 판정용
    await resolveBoard();
    if (!aliveEnemies().length) await afterWaveDown();
  } catch (err) {
    console.error("[battle] skill failed", err);
    showMsg("스킬 처리 오류");
  } finally {
    B.busy = false;
    B.lockAt = 0;
    B.skillUsed = false;      // '스킬 사용 턴' 판정은 이 판 해소까지만
    updateBattleHud();
    ensurePlayable();
  }
}

/* ---------- 상태 복구 안전장치 ----------
   어떤 예외가 나도 보드가 잠기지 않도록 한다. */
function forceUnlock() {
  if (!B.active || B.over) return;
  console.warn("[battle] watchdog unlock");
  B.drag = null;
  B.resolving = false;
  B.busy = false;
  B.lockAt = 0;
  clearSelection();
  stopMoveTimer();
  updateBattleHud();
  ensurePlayable();
}
setInterval(() => {
  if (!B.active || B.over || !B.busy || !B.lockAt) return;
  if (Date.now() - B.lockAt > 12000) forceUnlock();
}, 1500);

/* ---------- HUD ---------- */
function updateBattleHud() {
  const tgt = targetEnemy();
  const wave = B.waves[B.wi] || {};
  const alive = aliveEnemies();
  const maxTurns = alive.length ? Math.min(...alive.map((e) => e.turnLeft)) : 0;
  if (tgt) {
    $("#boss-name").textContent = tgt.name;
    $("#boss-hp-fill").style.width = Math.max(0, (tgt.hp / tgt.maxHp) * 100) + "%";
    $("#boss-hp-text").textContent = `${fmt(tgt.hp)} / ${fmt(tgt.maxHp)}`;
    $("#boss-attr").textContent = ATTR_KO[tgt.attr];
    $("#boss-attr").style.background = attrCircle(tgt.attr);
  } else {
    $("#boss-name").textContent = wave.name || "";
    $("#boss-hp-fill").style.width = "0%";
    $("#boss-hp-text").textContent = "0 / 0";
  }
  const sub = B.enemies.length > 1
    ? `${wave.name || ""} · 적 ${alive.length}/${B.enemies.length}체`
    : (wave.title && (!tgt || wave.title !== tgt.name) ? wave.title : "");
  $("#boss-title").textContent = sub;
  const tp = Math.max(0, (B.teamHp / B.teamMax) * 100);
  $("#team-fill").style.width = tp + "%";
  $("#team-text").textContent = `${fmt(B.teamHp)} / ${fmt(B.teamMax)}`;
  $("#turn-left").textContent = alive.length ? Math.max(0, maxTurns) : 0;
  $("#turn-box").classList.toggle("warn", alive.length > 0 && maxTurns <= 1);
  $("#wave-left").textContent = `${B.wi + 1}/${B.waves.length}`;
  $$(".pcard").forEach((c, i) => {
    const u = B.units[i];
    if (!u) return;
    const g = c.querySelector(".pc-gauge b");
    const t = c.querySelector(".pc-gauge em");
    if (g) g.style.width = Math.min(100, (u.gauge / u.cd) * 100) + "%";
    if (t) t.textContent = (i === 0 ? "L " : "") + (u.gauge >= u.cd ? "READY" : `${Math.max(1, u.cd - u.gauge)}턴`);
    c.classList.toggle("ready", u.alive && u.gauge >= u.cd && !B.busy);
    c.classList.toggle("dead", !u.alive);
  });
  const buffs = [];
  B.buffs.forEach((b) => buffs.push(`<span class="buff-chip enh">${attrLabel(b.attr)} ×${b.mult} (${b.turns})</span>`));
  if (B.shield) buffs.push(`<span class="buff-chip shield">방패 ${Math.round(B.shield.pct * 100)}% (${B.shield.turns})</span>`);
  if (B.lsShield > 0) buffs.push(`<span class="buff-chip shield">LS 경감 ${Math.round(B.lsShield * 100)}%</span>`);
  if (B.lsMult > 1.001) buffs.push(`<span class="buff-chip enh">LS ×${B.lsMult.toFixed(2)}</span>`);
  if (B.moveBonus) buffs.push(`<span class="buff-chip enh">조작 +${B.moveBonus.sec}s (${B.moveBonus.turns})</span>`);
  if (B.comboBonus) buffs.push(`<span class="buff-chip enh">+${B.comboBonus.n}콤보 (${B.comboBonus.turns})</span>`);
  const strip = $("#buff-strip");
  if (strip) strip.innerHTML = buffs.join("");
  paintEnemies();
}

/* ---------- 전투 시작 / 종료 ---------- */
function startBattle(r) {
  const s = r.stage;
  B.stage = s;
  B.waves = s.waves || [];
  B.wi = 0;
  B.plan = r.plan || { items: [] };
  B.loot = { egg: 0, box: 0 };
  B.volley = [];
  B.pending = [];
  paintLoot();
  B.active = true; B.over = false; B.busy = false; B.resolving = false;
  B.turns = 0; B.maxCombo = 0; B.orbs = 0; B.dmg = 0;
  B.buffs = []; B.shield = null; B.moveStart = 0; B.drag = null;
  B.skillUsed = false; B.turnStats = null; B.lsMult = 1; B.lsShield = 0;
  B.moveBonus = null; B.comboBonus = null;
  B.leader = r.leader || null;
  B.token = r.token;
  B.wavesCleared = 0;
  B.combo = 0;
  B.lockAt = 0;
  const L = B.leader || {};
  B.moveMs = BASE_MOVE_MS + (L.moveBonus || 0) * 1000;
  B.units = (r.units || []).map((u, i) => ({
    ...u,
    atkEff: Math.round(u.atk * leaderAtk(u.attr)),
    recEff: Math.round(u.rec * (L.rec || 1)),
    gauge: 0,
    cd: Math.max(5, Math.round(((u.skill && u.skill.cd) || 15) * 0.6)),
    alive: true,
    isLeader: i === 0,
  }));
  if (!B.units.length) { toast("팀을 편성하세요."); return; }
  B.teamMax = Math.round(B.units.reduce((a, u) => a + u.hp, 0) * (L.hp || 1));
  B.teamHp = B.teamMax;
  B.enemies = makeEnemies(B.waves[0]);
  B.target = 0;

  $("#stage-img").src = s.art;
  $("#stage-img").alt = s.name;
  $("#stage-cap").textContent = `${M.dmap[s.dungeon].name} · ${s.floor}층 · ${s.name}`;
  $("#leader-chip").innerHTML = B.leader
    ? `<b>LEADER <span class="lc-name">${esc(B.leader.name)}</span></b><span>${esc(B.leader.desc)}</span>${leaderBadges()}`
    : "";
  fxEl.innerHTML = "";

  $("#party-row").innerHTML = B.units.map((u, i) => `
    <button class="pcard lb-${Math.min(4, u.plus || 0)} ${i === 0 ? "leader" : ""}" data-p="${i}" style="--lbcol:${ATTR_HEX[u.attr]}">
      <img src="${u.art}" alt="${esc(u.name)}" style="${tintCss(u)}">
      ${lbFx(Math.min(4, u.plus || 0))}
      <span class="pc-shade"></span>
      <span class="pc-attr" style="background:${attrCircle(u.attr)}">${ATTR_KO[u.attr]}</span>
      ${u.passive ? `<span class="pc-awake" title="${esc(u.passive.name)}">${u.passive.k === "twin" ? "2체" : u.passive.k === "skill" ? "SK+" : "RCV"}</span>` : ""}
      <span class="pc-dmg"></span>
      <span class="pc-name">${esc(u.name)}</span>
      <span class="pc-gauge"><b></b><em>${i === 0 ? "L " : ""}${u.cd}턴</em></span>
    </button>`).join("");
  $$("#party-row .pcard").forEach((c) => c.addEventListener("click", () => {
    const i = Number(c.dataset.p);
    const u = B.units[i];
    if (!u) return;
    if (B.busy || B.resolving) return;
    if (!u.alive) { toast(`${u.name}은(는) 전투 불능입니다.`); return; }
    if (u.gauge < u.cd) {
      toast(`${u.skill.name} · ${u.skill.desc} (게이지 ${u.gauge}/${u.cd} · 같은 속성 드롭을 맞추면 충전)`);
      return;
    }
    useSkill(i);
  }));

  buildEnemyRow();
  go("play");
  newBoard();
  paintLoot();
  updateBattleHud();
  showMsg(`${B.enemies.map((e) => e.name).join(" · ")} 등장!`);
  if (B.enemies.some((e) => e.pre)) setTimeout(() => preemptiveStrike(), 620);
  if (!sessionStorage.getItem("arcana-tip-v3")) {
    setTimeout(() => { if (B.active) showMsg("오브를 끌어 3개 이상 · 적을 탭하면 타겟"); }, 1700);
    setTimeout(() => { try { sessionStorage.setItem("arcana-tip-v3", "1"); } catch (e) { /* noop */ } }, 3600);
  }
}

/* ---------- 리더 조건 · 선제공격 · 전리품 연출 ---------- */
function leaderBadges() {
  const L = B.leader || {};
  const out = [];
  Object.entries(L.atkAttr || {}).forEach(([a, v]) => out.push(`${ATTR_KO[a]} ${v}x`));
  if (L.atkAll && L.atkAll > 1) out.push(`전체 ${L.atkAll}x`);
  if (L.comboRamp) out.push(`콤보 ${L.comboRamp.min}+`);
  if (L.atkCombo) out.push(`${L.atkCombo.min}콤보+`);
  if (L.atkAttrs) out.push(`${L.atkAttrs.min}속성+`);
  if (L.attrSets) out.push(`지정 ${L.attrSets.length}조합`);
  if (L.link) out.push(L.link.attr ? `${ATTR_KO[L.link.attr]} 연결` : "연결");
  if (L.attrCombo) out.push(`${ATTR_KO[L.attrCombo.attr]} 다콤보`);
  if (L.hpAbove) out.push(`HP ${Math.round(L.hpAbove.pct * 100)}%+`);
  if (L.hpBelow) out.push(`HP ${Math.round(L.hpBelow.pct * 100)}%-`);
  if (L.skillTurn) out.push("스킬 턴");
  if (L.shield) out.push(`경감 ${Math.round(L.shield.pct * 100)}%`);
  if (L.hp && L.hp !== 1) out.push(`HP ${L.hp}x`);
  if (L.rec && L.rec !== 1) out.push(`회복 ${L.rec}x`);
  if (L.moveBonus) out.push(`조작 +${L.moveBonus}s`);
  const chips = out.slice(0, 2).map((t) => `<i class="lb-chip">${esc(t)}</i>`).join("");
  const awake = [];
  B.units.forEach((u) => {
    if (!u.passive) return;
    const tag = u.passive.k === "twin" ? "2체 공격" : u.passive.k === "skill" ? "스킬 부스트" : "회복 강화";
    if (!awake.includes(tag)) awake.push(tag);
  });
  return `<span class="lb-wrap">${chips}${awake.slice(0, 1).map((t) => `<i class="lb-chip awake">${t}</i>`).join("")}</span>`;
}

async function preemptiveStrike() {
  if (!B.active || B.over) return;
  const e = B.enemies.find((x) => x.alive && x.pre);
  if (!e) return;
  const an = enemyAnchor(e.idx);
  popup("선제공격!", "#ffd76b", an.x, Math.max(10, an.y - 12), 15);
  showMsg(`${e.name}의 선제공격!`);
  await sleep(280);
  await enemyAttack(e, true);
}

function paintLoot() {
  const box = $("#loot-box");
  if (!box) return;
  const total = (B.loot.egg || 0) + (B.loot.box || 0);
  box.hidden = !B.active || total === 0;
  const eggEl = box.querySelector(".lb-egg");
  const bxEl = box.querySelector(".lb-box");
  if (eggEl) eggEl.innerHTML = `${lootSVG("egg")}<b>${B.loot.egg || 0}</b>`;
  if (bxEl) bxEl.innerHTML = `${lootSVG("box")}<b>${B.loot.box || 0}</b>`;
}

function flyToCounter(rect, kind) {
  const tgt = $(kind === "egg" ? "#loot-box .lb-egg" : "#loot-box .lb-box");
  if (!tgt || !rect) return;
  const tr = tgt.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = "loot-fly " + kind;
  el.innerHTML = lootSVG(kind);
  el.style.left = rect.left + rect.width / 2 + "px";
  el.style.top = rect.top + rect.height / 2 + "px";
  document.body.appendChild(el);
  void el.offsetWidth;
  el.style.transform = `translate(${tr.left + tr.width / 2 - (rect.left + rect.width / 2)}px, ${
    tr.top + tr.height / 2 - (rect.top + rect.height / 2)}px) scale(.65)`;
  setTimeout(() => {
    el.remove();
    if (kind === "egg") B.loot.egg = (B.loot.egg || 0) + 1;
    else B.loot.box = (B.loot.box || 0) + 1;
    paintLoot();
    tgt.classList.remove("pop");
    void tgt.offsetWidth;
    tgt.classList.add("pop");
  }, 560);
}

/** 적이 쓰러진 자리에서 알/상자가 튀어나와 상단 카운터로 빨려 들어간다. */
function collectDropsFor(enemy) {
  const items = (B.plan.items || []).filter((it) => it.w === B.wi && it.e === enemy.idx);
  if (!items.length) return;
  const card = $(`#enemy-row .efoe[data-e="${enemy.idx}"]`);
  const rect = card ? card.getBoundingClientRect() : null;
  items.forEach((it, k) => {
    setTimeout(() => {
      const box = document.createElement("div");
      box.className = "loot-pop " + (it.k === "egg" ? "egg" : "box");
      box.innerHTML = lootSVG(it.k === "egg" ? "egg" : "box");
      fxEl.appendChild(box);
      const r = rect || stageEl.getBoundingClientRect();
      const st = stageEl.getBoundingClientRect();
      box.style.left = ((r.left + r.width / 2 - st.left) / st.width) * 100 + "%";
      box.style.top = ((r.top + r.height * 0.5 - st.top) / st.height) * 100 + "%";
      setTimeout(() => {
        const br = box.getBoundingClientRect();
        box.remove();
        flyToCounter(br, it.k === "egg" ? "egg" : "box");
      }, 420);
    }, 140 + k * 130);
  });
}

async function afterWaveDown() {
  if (!B.active || B.over) return;
  B.wavesCleared++;
  clearComboMeter();
  if (B.wi < B.waves.length - 1) {
    B.wi++;
    const w = B.waves[B.wi];
    B.enemies = makeEnemies(w);
    B.target = 0;
    buildEnemyRow();
    updateBattleHud();
    const flash = document.createElement("div");
    flash.className = "wave-flash";
    flash.textContent = `WAVE ${B.wi + 1}`;
    fxEl.appendChild(flash);
    await sleep(880);
    flash.remove();
    showMsg(`${w.name}${w.enemies && w.enemies.length > 1 ? ` ${w.enemies.length}체` : ""} 등장!`);
    ensurePlayable();
    if (B.enemies.some((e) => e.pre)) setTimeout(() => preemptiveStrike(), 500);
    return;
  }
  await victory();
}

function battleScore() {
  const turnBonus = Math.max(0, 40 - B.turns) * 260;
  const noDeath = B.teamHp > 0 ? 3000 : 0;
  return Math.round(B.dmg + B.maxCombo * 320 + turnBonus + noDeath);
}

async function finishBattle(win, silent) {
  const payload = {
    token: B.token, win: !!win, score: battleScore(),
    maxCombo: B.maxCombo, turns: B.turns, orbs: B.orbs,
  };
  B.active = false;
  B.over = true;
  try {
    const r = await api("battle/finish", { method: "POST", body: JSON.stringify(payload) });
    applyProfile(r.profile);
    return r;
  } catch (e) {
    if (!silent) toast(e.message);
    return null;
  }
}

function nextStageInfo(s) {
  const d = M.dmap[s.dungeon];
  if (!d) return null;
  const stages = d.stages || [];
  const nxt = stages[s.floor];                 // floor는 1부터 → 같은 던전 다음 층
  if (nxt) return { kind: "stage", stage: nxt };
  const list = M.dungeons || [];
  const di = list.findIndex((x) => x.id === s.dungeon);
  for (let i = di + 1; i < list.length; i++) {
    const first = (list[i].stages || [])[0];
    if (first && stageUnlocked(first)) return { kind: "dungeon", stage: first, dungeon: list[i] };
  }
  return null;
}

function rewardIcon(d) {
  if (d.k === "mat") return matIcon(d.id, "mi");
  if (d.k === "gold") return "🪙";
  return `<img src="${(M.units[d.id] || {}).art || ""}" style="width:16px;height:16px;border-radius:3px;object-fit:cover">`;
}

async function victory() {
  if (B.over) return;
  B.over = true; B.active = false; B.busy = true;
  const s = B.stage;
  const score = battleScore();
  const r = await finishBattle(true, false);
  const rw = (r && r.rewards) || { gold: 0, gems: 0, exp: 0, drops: [], unitDrops: [] };
  const drops = rw.drops || [];
  const units = rw.unitDrops || [];
  const chance = Math.round((rw.unitDropChance || 0) * 100);

  const refundTag = (rf) => `${rf && rf.gems ? `💎+${rf.gems} ` : ""}${rf && rf.gold ? `🪙+${fmt(rf.gold)}` : ""}`;
  const dropHtml = drops.map((d) => `<div class="row"><span>${rewardIcon(d)} ${esc(d.name)}${
    d.src === "egg" ? ' <i class="src-tag egg">알</i>' : d.src === "box" ? ' <i class="src-tag box">상자</i>' : ""
  }</span><b>${d.k === "plus" ? `+${d.plus || 1} 돌파` : d.k === "gold" ? "+" + fmt(d.n)
    : d.k === "refund" ? `＋4 초과 환급 ${refundTag(d.refund)}`
    : "×" + d.n}</b></div>`).join("");

  const unitHtml = units.map((u) => `
    <div class="unit-get ${u.new ? "new" : ""}">
      <div class="ug-art"><img src="${u.art}" alt="${esc(u.name)}"><span class="ug-glow"></span>
        ${u.new ? '<i class="ug-new">NEW</i>' : u.dupe ? '<i class="ug-new dupe">돌파</i>' : ""}</div>
      <div class="ug-body"><b>${esc(u.name)}</b>
        <span>${u.rarity} · ${ATTR_KO[u.attr]} 속성 · 적 캐릭터 획득</span>
        ${u.refund ? `<em>＋4 초과 — ${u.refund.gems ? `💎+${u.refund.gems} ` : ""}${u.refund.gold ? `🪙+${fmt(u.refund.gold)}` : ""} 환급</em>`
          : u.boxFull ? "<em>박스가 가득 차 골드로 전환</em>"
          : u.dupe ? `<em>이미 보유 중 — 한계돌파 +${u.plus || 1}</em>` : u.new ? "<em>박스에 추가되었습니다</em>" : "<em>박스가 가득 차 골드로 전환</em>"}</div>
    </div>`).join("");

  const nx = nextStageInfo(s);
  const nxLabel = nx ? (nx.kind === "stage" ? "다음 스테이지" : "다음 던전") : "";
  openModal(`<h3>원정 성공</h3>
    <div class="sub">${esc(M.dmap[s.dungeon].name)} · ${esc(s.name)} · 웨이브 ${B.waves.length} 돌파</div>
    <div class="big">${fmt(score)} 점</div>
    ${unitHtml ? `<div class="unit-get-wrap">${unitHtml}</div>` : ""}
    <div class="rows">
      <div class="row"><span>획득 EXP</span><b>+${fmt(rw.exp)}</b></div>
      <div class="row"><span>골드</span><b>+${fmt(rw.gold)}</b></div>
      ${rw.gems ? `<div class="row"><span>첫 클리어 마법석</span><b>+${rw.gems}</b></div>` : ""}
      <div class="row"><span>최대 콤보</span><b>${B.maxCombo} COMBO</b></div>
      <div class="row"><span>사용 턴</span><b>${B.turns} 턴</b></div>
      ${dropHtml}
    </div>
    ${units.length ? "" : `<p class="drop-rate">적 캐릭터 드랍 ${chance}% — 이번엔 나오지 않았습니다. 다음 원정에서 노려보세요.</p>`}
    ${nx ? `<p class="next-hint">${esc(nx.kind === "dungeon" ? nx.dungeon.name : nx.stage.name)}로 이어서 진행할 수 있습니다.</p>` : ""}
    <div class="btns">
      ${nx ? `<button class="btn primary" data-x="next">${nxLabel} →</button>` : ""}
      <button class="btn ${nx ? "" : "primary"}" data-x="out">목록으로</button>
      <button class="btn" data-x="again">다시 도전</button>
    </div>`);
  const ups = (r && r.rankUps) || [];
  $$("#modal-root [data-x]").forEach((b) => b.addEventListener("click", () => {
    const act = b.dataset.x;
    closeModal();
    const then = () => {
      if (act === "again") enterStage(s.id);
      else if (act === "next" && nx) enterStage(nx.stage.id);
      else { curDungeon = s.dungeon; stack = ["dungeon", "stages"]; showScreen("stages"); }
    };
    if (ups.length) showRankUp(ups, then);
    else then();
  }));
}

function showRankUp(ups, done) {
  const u = ups[0];
  openModal(`<h3>RANK UP!</h3>
    <div class="sub">수호자의 랭크가 올랐습니다</div>
    <div class="big">RANK ${u.rank}</div>
    <div class="rows">
      <div class="row"><span>최대 스태미너</span><b>${u.staminaMax}</b></div>
      <div class="row"><span>최대 팀 코스트</span><b>${u.costMax}</b></div>
      <div class="row"><span>스태미너</span><b>전체 회복</b></div>
      <div class="row"><span>보너스 마법석</span><b>+${u.gems}</b></div>
    </div>
    <div class="btns"><button class="btn primary" data-x="ok">확인</button></div>`);
  $("#modal-root [data-x=ok]").addEventListener("click", () => {
    closeModal();
    if (ups.length > 1) showRankUp(ups.slice(1), done);
    else if (done) done();
  });
}

async function defeat() {
  if (B.over) return;
  B.over = true; B.active = false;
  const s = B.stage;
  const left = B.enemies.reduce((a, e) => a + (e.alive ? e.hp : 0), 0);
  await finishBattle(false, true);
  openModal(`<h3>원정 실패</h3>
    <div class="sub">${esc(s.name)} · 팀이 전멸했습니다</div>
    <div class="rows">
      <div class="row"><span>최대 콤보</span><b>${B.maxCombo} COMBO</b></div>
      <div class="row"><span>남은 적 HP</span><b>${fmt(left)}</b></div>
      <div class="row"><span>사용 턴</span><b>${B.turns} 턴</b></div>
    </div>
    <div class="btns">
      <button class="btn" data-x="out">스테이지 목록</button>
      <button class="btn primary" data-x="again">다시 도전</button>
    </div>`);
  $$("#modal-root [data-x]").forEach((b) => b.addEventListener("click", () => {
    closeModal();
    if (b.dataset.x === "again") enterStage(s.id);
    else { stack = ["dungeon", "stages"]; showScreen("stages"); }
  }));
}

/* ============================================================
   캐릭터 허브
   ============================================================ */
function renderChar() {
  $("#char-sub").textContent = `보유 ${P.slotsUsed} / ${P.slots} · 코스트 ${P.cost}/${P.costMax}`;
  const ids = partyList();
  $("#char-team").innerHTML = [0, 1, 2, 3, 4].map((i) => {
    const id = ids[i];
    const d = id && M.units[id];
    if (!d) return `<div class="strip-empty">+</div>`;
    const r = P.unitMap[id] || {};
    const lb = lbN(r);
    return `<div class="strip-card lb-${lb} ${i === 0 ? "leader" : ""}" style="--lbcol:${ATTR_HEX[d.attr]}">
      <img src="${d.art}" alt="${esc(d.name)}" style="${tintCss(d)}">
      ${lbFx(lb)}
      <span class="sc-attr" style="background:${attrCircle(d.attr)}">${ATTR_KO[d.attr]}</span>
      ${r.plus ? `<span class="sc-lb">+${r.plus}</span>` : ""}
      <span class="sc-lv">Lv.${r.level || 1}</span></div>`;
  }).join("");
  bindLongPress("#char-team .strip-card", "unit");
  $("#char-leader").outerHTML = leaderPanelHtml(ids).replace('class="leader-panel"', 'class="leader-panel" id="char-leader"');
  const pw = partyPower();
  const sum = $("#char-summary");
  if (sum) {
    sum.innerHTML = `
      <div class="stat"><span>팀 HP</span><b>${fmt(pw.hp)}</b></div>
      <div class="stat atk"><span>공격력</span><b>${fmt(pw.atk)}</b></div>
      <div class="stat rec"><span>회복력</span><b>${fmt(pw.rec)}</b></div>
      <div class="stat"><span>전투력</span><b>${fmt(pw.power)}</b></div>`;
  }
  updateBadges();
}

function renderParty() {
  const pw = partyPower();
  $("#party-cost").textContent = `코스트 ${P.cost} / ${P.costMax}`;
  const ids = partyList();
  $("#team-stats").innerHTML = `
    <div class="stat"><span>HP</span><b>${fmt(pw.hp)}</b></div>
    <div class="stat atk"><span>공격력</span><b>${fmt(pw.atk)}</b></div>
    <div class="stat rec"><span>회복력</span><b>${fmt(pw.rec)}</b></div>
    <div class="stat"><span>전투력</span><b>${fmt(pw.power)}</b></div>`;
  const row = [0, 1, 2, 3, 4].map((i) => {
    const id = ids[i];
    const d = id && M.units[id];
    if (!d) return `<button class="slot ${selSlot === i ? "sel" : ""}" data-slot="${i}"><span class="sl-plus">+</span></button>`;
    const r = P.unitMap[id] || {};
    const lb = lbN(r);
    return `<button class="slot filled lb-${lb} ${selSlot === i ? "sel" : ""}" data-slot="${i}" style="--lbcol:${ATTR_HEX[d.attr]}">
      <img src="${d.art}" alt="${esc(d.name)}" style="${tintCss(d)}">
      ${lbFx(lb)}
      <span class="sl-attr" style="background:${attrCircle(d.attr)}">${ATTR_KO[d.attr]}</span>
      ${i === 0 ? '<span class="sl-leader">LEADER</span>' : ""}
      <span class="sl-name">${esc(d.name)}${r.plus ? "+" + r.plus : ""}</span></button>`;
  }).join("");
  $("#slot-row").innerHTML = row;
  $$("#slot-row .slot").forEach((b) => b.addEventListener("click", () => {
    selSlot = Number(b.dataset.slot);
    renderParty();
  }));
  $("#party-leader").outerHTML = leaderPanelHtml(ids).replace('class="leader-panel"', 'class="leader-panel" id="party-leader"');
  const over = P.cost > P.costMax;
  if (over) $("#party-cost").style.color = "#ff9b9b";

  const owned = ownedUnits().sort((a, b) => {
    const ra = RAR_STARS[b.def.rarity] - RAR_STARS[a.def.rarity];
    if (ra) return ra;
    return (b.level || 1) - (a.level || 1);
  });
  $("#party-grid").innerHTML = owned.map((u) => unitCard(u)).join("");
  $$("#party-grid [data-unit]").forEach((b) => b.addEventListener("click", () => {
    if (lpSwallow()) return;
    pickUnit(b.dataset.unit);
  }));
  bindLongPress("#party-grid .ugrid-card", "unit");
}

let selSlot = 0;
async function pickUnit(id) {
  const slots = partyList().slice(0, 5);
  while (slots.length < 5) slots.push(null);
  const at = slots.indexOf(id);
  if (at === selSlot) { toast("이미 이 슬롯에 있습니다."); return; }
  if (at >= 0) {
    const tmp = slots[selSlot];
    slots[selSlot] = id;
    slots[at] = tmp;
  } else {
    slots[selSlot] = id;
  }
  const filled = slots.filter(Boolean);
  if (new Set(filled).size !== filled.length) {
    toast("같은 캐릭터는 한 번만 편성할 수 있습니다.");
    renderParty();
    return;
  }
  try {
    const r = await api("party", { method: "POST", body: JSON.stringify({ slots }) });
    applyProfile(r.profile);
    renderParty();
    toast(`${M.units[id].name} 편성 완료`);
  } catch (e) { toast(e.message); }
}

/* ============================================================
   캐릭터 일람
   ============================================================ */
let boxMode = "unit", boxAttr = "all", boxSort = "rarity";
function renderBox() {
  $("#box-sub").textContent = `${P.slotsUsed} / ${P.slots} · 소재 ${Object.keys(P.materials).length}종`;
  $("#box-attrs").innerHTML = [
    `<button class="chip ${boxMode === "unit" ? "on" : ""}" data-m="unit">캐릭터</button>`,
    `<button class="chip ${boxMode === "mat" ? "on" : ""}" data-m="mat">소재</button>`,
    ...(boxMode === "unit" ? [["rarity", "등급순"], ["level", "레벨순"], ["name", "이름순"]] : [])
      .map(([k, l]) => `<button class="chip ${boxSort === k ? "on" : ""}" data-s="${k}">${l}</button>`),
  ].join("");
  $("#box-sorts").innerHTML = boxMode === "unit"
    ? ["all", ...ATTR_ORDER.slice(0, 5)].map((a) =>
      `<button class="chip ${boxAttr === a ? "on" : ""}" data-a="${a}">${a === "all" ? "전체" : ATTR_KO[a]}</button>`).join("")
    : "";
  $$("#box-attrs [data-m]").forEach((b) => b.addEventListener("click", () => { boxMode = b.dataset.m; renderBox(); }));
  $$("#box-attrs [data-a]").forEach((b) => b.addEventListener("click", () => {
    boxAttr = b.dataset.a;
    $("#box-attrs").querySelectorAll("[data-a]").forEach((x) => x.classList.toggle("on", x.dataset.a === boxAttr));
  }));
  $$("#box-sorts [data-s]").forEach((b) => b.addEventListener("click", () => { boxSort = b.dataset.s; renderBox(); }));

  if (boxMode === "mat") {
    $("#box-grid").hidden = true;
    $("#mat-grid").hidden = false;
    const list = M.matList.filter((m) => (P.materials[m.id] || 0) > 0 || m.exp > 0);
    $("#mat-grid").innerHTML = list.map((m) => {
      const q = P.materials[m.id] || 0;
      return `<div class="mat-cell ${q ? "" : "dim"}">${matIcon(m.id)}
        <b>${esc(m.name)}</b>
        ${m.exp ? `<span class="mat-exp">EXP ${fmt(m.exp)}</span>` : `<span class="mat-exp">진화 재료</span>`}
        <em>×${q}</em></div>`;
    }).join("");
    $("#box-note").textContent = "소재는 캐릭터 슬롯을 차지하지 않습니다. 강화·진화 화면에서 선택해 사용합니다.";
    return;
  }
  $("#box-grid").hidden = false;
  $("#mat-grid").hidden = true;
  $("#box-note").textContent = "캐릭터를 탭하면 상세 정보와 잠금·매각을 할 수 있습니다.";
  let list = ownedUnits();
  if (boxAttr !== "all") list = list.filter((u) => u.def.attr === boxAttr);
  list.sort((a, b) => {
    if (boxSort === "level") return (b.level || 1) - (a.level || 1);
    if (boxSort === "name") return a.def.name.localeCompare(b.def.name);
    const ra = RAR_STARS[b.def.rarity] - RAR_STARS[a.def.rarity];
    if (ra) return ra;
    return (b.level || 1) - (a.level || 1);
  });
  $("#box-grid").innerHTML = list.map((u) => unitCard(u)).join("");
  $$("#box-grid [data-unit]").forEach((b) => b.addEventListener("click", () => {
    if (lpSwallow()) return;
    openUnitDetail(b.dataset.unit);
  }));
  bindLongPress("#box-grid .ugrid-card", "unit");
}

/* ============================================================
   캐릭터 도감 (일러스트 갤러리)
   ============================================================ */
let DEX_REV = {};              // 진화체 id -> 진화 전 id
let dexCat = "all", dexAttr = "all";
function buildDexIndex() {
  DEX_REV = {};
  (M.unitList || []).forEach((u) => { if (u.evo && u.evo.to) DEX_REV[u.evo.to] = u.id; });
}
function dexNo(id) {
  const i = (M.unitList || []).findIndex((u) => u.id === id);
  return i < 0 ? "---" : String(i + 1).padStart(3, "0");
}
function dexCatOf(id) {
  const d = M.units[id];
  if (d && d.enemy) return "enemy";
  if (String(id).startsWith("littlet_")) return "littlet";
  if (DEX_REV[id]) return "evo";
  return "base";
}
/* 한 캐릭터의 진화 전/후 일러스트 체인 */
function selfSide(id, chain) {
  if (!chain) return "after";
  return chain.before && chain.before.id === id ? "before" : "after";
}
function artChain(id) {
  const d = M.units[id];
  if (!d) return null;
  if (d.evo && M.units[d.evo.to]) {
    return { before: d, after: M.units[d.evo.to] };
  }
  const pre = DEX_REV[id] && M.units[DEX_REV[id]];
  if (pre) return { before: pre, after: d };
  return null;
}

function renderDex() {
  const owned = (M.unitList || []).filter((u) => P.unitMap[u.id]).length;
  const total = (M.unitList || []).length;
  $("#dex-sub").textContent = `수집 ${owned} / ${total} · ${total ? Math.round((owned / total) * 100) : 0}%`;
  const cats = [["all", "전체"], ["base", "기본"], ["evo", "진화체"], ["enemy", "던전 적"], ["littlet", "리틀"]];
  $("#dex-cats").innerHTML = cats.map(([k, l]) =>
    `<button class="chip ${dexCat === k ? "on" : ""}" data-dc="${k}">${l}</button>`).join("");
  $("#dex-attrs").innerHTML = ["all", ...ATTR_ORDER.slice(0, 5)].map((a) =>
    `<button class="chip ${dexAttr === a ? "on" : ""}" data-da="${a}">${a === "all" ? "전체 속성" : ATTR_KO[a]}</button>`).join("");
  $$("#dex-cats [data-dc]").forEach((b) => b.addEventListener("click", () => { dexCat = b.dataset.dc; renderDex(); }));
  $$("#dex-attrs [data-da]").forEach((b) => b.addEventListener("click", () => { dexAttr = b.dataset.da; renderDex(); }));

  let list = (M.unitList || []).slice();
  if (dexCat !== "all") list = list.filter((u) => dexCatOf(u.id) === dexCat);
  if (dexAttr !== "all") list = list.filter((u) => u.attr === dexAttr);
  const grid = $("#dex-grid");
  if (!list.length) {
    grid.innerHTML = `<p class="dex-empty">조건에 맞는 캐릭터가 없습니다.</p>`;
    return;
  }
  grid.innerHTML = list.map((u) => {
    const row = P.unitMap[u.id];
    const has = !!row;
    const chain = artChain(u.id);
    const lb = lbN(row);
    return `<button class="dex-card r-${u.rarity} lb-${lb} ${has ? "owned" : "locked"}" data-dex="${u.id}"
        aria-label="${esc(u.name)} 도감 ${dexNo(u.id)}" style="--lbcol:${ATTR_HEX[u.attr]}">
      <span class="dex-art"><img src="${u.art}" alt="" loading="lazy" style="${tintCss(u)}">
        ${lbFx(lb)}
        ${has ? "" : '<span class="dex-veil"></span><span class="dex-lock">미보유</span>'}
        ${chain ? '<span class="dex-evo-tag">진화</span>' : ""}
        ${row && row.plus ? `<span class="dex-plus">+${row.plus}</span>` : ""}
      </span>
      <span class="dex-no">No.${dexNo(u.id)}</span>
      <span class="dex-name">${esc(u.name)}</span>
      <span class="dex-meta"><i class="dex-attr" style="background:${ATTR_HEX[u.attr]}"></i>${u.rarity}
        ${has ? ` · Lv.${row.level}` : " · 미보유"}</span>
    </button>`;
  }).join("");
  $$("#dex-grid [data-dex]").forEach((b) => b.addEventListener("click", () => {
    if (lpSwallow()) return;
    openArtViewer(b.dataset.dex);
  }));
  bindLongPress("#dex-grid [data-dex]", "dex");
}

/* ============================================================
   풀스크린 일러스트 감상 모드
   ============================================================ */
const VIEW = { id: null, side: "after", scale: 1, tx: 0, ty: 0, taps: 0, tapTimer: null, pointers: new Map(), baseDist: 0, baseScale: 1 };
function viewerOpen() { return $("#viewer-root").classList.contains("show"); }
function openArtViewer(id, opts) {
  const d = M.units[id];
  if (!d) return;
  const chain = artChain(id);
  const side = opts && opts.side ? opts.side : selfSide(id, chain);
  VIEW.id = id; VIEW.side = side; VIEW.scale = 1; VIEW.tx = 0; VIEW.ty = 0;
  paintViewer();
  $("#viewer-root").classList.add("show");
  document.body.classList.add("viewing");
}
function viewerUnit() {
  const d = M.units[VIEW.id];
  const chain = d ? artChain(VIEW.id) : null;
  if (chain) return VIEW.side === "before" ? chain.before : chain.after;
  return d;
}
function paintViewer() {
  const d = viewerUnit();
  if (!d) return;
  const row = P.unitMap[VIEW.id] || {};
  const chain = artChain(VIEW.id);
  const owned = !!P.unitMap[VIEW.id];
  const root = $("#viewer-root");
  root.innerHTML = `<div class="av" data-av-bg>
    <div class="av-bg" style="background-image:url('${d.art}');--attr:${ATTR_HEX[d.attr]}"></div>
    <div class="av-stage" id="av-stage">
      <img class="av-img" id="av-img" src="${d.art}" alt="${esc(d.name)} 일러스트">
    </div>
    <div class="av-bar top">
      <span class="av-no">No.${dexNo(d.id)}</span>
      <span class="av-attr" style="color:${ATTR_HEX[d.attr]}">${ATTR_KO[d.attr]}</span>
      <span class="av-rar">${rarityStars(d.rarity)}</span>
      <button class="av-x" data-av-x aria-label="닫기">×</button>
    </div>
    <div class="av-bar bottom">
      <div class="av-name"><b>${esc(d.name)}</b><span>${esc(d.title)}</span></div>
      <div class="av-side-row">
        ${chain ? `<div class="av-side">
          <button class="${VIEW.side === "before" ? "on" : ""}" data-av-side="before">진화 전</button>
          <button class="${VIEW.side === "after" ? "on" : ""}" data-av-side="after">진화 후</button>
        </div>` : ""}
        <div class="av-tools">
          <button data-av-zoom="out" aria-label="축소">−</button>
          <button data-av-zoom="reset" aria-label="원래 크기">1:1</button>
          <button data-av-zoom="in" aria-label="확대">+</button>
        </div>
      </div>
      <div class="av-foot-row">
        <span class="av-own">${owned ? `보유 · Lv.${row.level}${row.plus ? " +" + row.plus : ""}` : "미보유 · 소환 또는 진화로 획득"}</span>
        <button class="av-detail" data-av-detail>상세 정보 ›</button>
      </div>
    </div>
    <div class="av-hint">화면을 탭하면 닫힙니다 · 두 번 탭하면 확대</div>
  </div>`;
  applyViewerZoom();
  bindViewer();
}
function applyViewerZoom() {
  const img = $("#av-img");
  if (!img) return;
  img.style.transform = `translate(${VIEW.tx}px, ${VIEW.ty}px) scale(${VIEW.scale})`;
  const stage = $("#av-stage");
  if (stage) stage.classList.toggle("zoomed", VIEW.scale > 1.01);
}
function closeArtViewer() {
  $("#viewer-root").classList.remove("show");
  $("#viewer-root").innerHTML = "";
  document.body.classList.remove("viewing");
  VIEW.pointers.clear();
}
function bindViewer() {
  const root = $("#viewer-root");
  const x = root.querySelector("[data-av-x]");
  if (x) x.addEventListener("click", (e) => { e.stopPropagation(); closeArtViewer(); });
  root.querySelectorAll("[data-av-side]").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    VIEW.side = b.dataset.avSide;
    const d = viewerUnit();
    const img = $("#av-img");
    if (img && d) { img.src = d.art; }
    const bg = root.querySelector(".av-bg");
    if (bg && d) bg.style.backgroundImage = `url('${d.art}')`;
    root.querySelectorAll("[data-av-side]").forEach((n) => n.classList.toggle("on", n.dataset.avSide === VIEW.side));
  }));
  root.querySelectorAll("[data-av-zoom]").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    const k = b.dataset.avZoom;
    if (k === "in") VIEW.scale = Math.min(3, VIEW.scale + 0.5);
    else if (k === "out") { VIEW.scale = Math.max(1, VIEW.scale - 0.5); if (VIEW.scale === 1) { VIEW.tx = 0; VIEW.ty = 0; } }
    else { VIEW.scale = 1; VIEW.tx = 0; VIEW.ty = 0; }
    applyViewerZoom();
  }));
  const det = root.querySelector("[data-av-detail]");
  if (det) det.addEventListener("click", (e) => {
    e.stopPropagation();
    const id = VIEW.id, side = VIEW.side;
    closeArtViewer();
    openUnitDetail(id, { side });
  });
  const stage = $("#av-stage");
  if (stage) {
    const hideBars = () => root.querySelector(".av").classList.toggle("bare");
    stage.addEventListener("click", (e) => {
      e.stopPropagation();
      VIEW.taps += 1;
      if (VIEW.taps === 1) {
        VIEW.tapTimer = setTimeout(() => {
          VIEW.taps = 0;
          if (VIEW.scale > 1.01) { hideBars(); return; }
          closeArtViewer();
        }, 280);
      } else {
        clearTimeout(VIEW.tapTimer);
        VIEW.taps = 0;
        VIEW.scale = VIEW.scale > 1.01 ? 1 : 2;
        if (VIEW.scale === 1) { VIEW.tx = 0; VIEW.ty = 0; }
        applyViewerZoom();
      }
    });
    stage.addEventListener("pointerdown", (e) => {
      VIEW.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (VIEW.pointers.size === 2) {
        const [a, b] = Array.from(VIEW.pointers.values());
        VIEW.baseDist = Math.hypot(a.x - b.x, a.y - b.y);
        VIEW.baseScale = VIEW.scale;
      }
    });
    stage.addEventListener("pointermove", (e) => {
      if (!VIEW.pointers.has(e.pointerId)) return;
      const prev = VIEW.pointers.get(e.pointerId);
      VIEW.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (VIEW.pointers.size === 2) {
        const [a, b] = Array.from(VIEW.pointers.values());
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (VIEW.baseDist > 0) VIEW.scale = Math.min(3, Math.max(1, (dist / VIEW.baseDist) * VIEW.baseScale));
        if (VIEW.scale === 1) { VIEW.tx = 0; VIEW.ty = 0; }
        applyViewerZoom();
      } else if (VIEW.scale > 1.01) {
        VIEW.tx += e.clientX - prev.x;
        VIEW.ty += e.clientY - prev.y;
        applyViewerZoom();
      }
    });
    const up = (e) => { VIEW.pointers.delete(e.pointerId); };
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", up);
  }
  const bg = root.querySelector("[data-av-bg]");
  if (bg) bg.addEventListener("click", (e) => { if (e.target === bg) closeArtViewer(); });
}

function openUnitDetail(id, opts) {
  const d = M.units[id];
  const r = P.unitMap[id];
  const o = opts || {};
  if (!d) return;
  const owned = !!r;
  const chain = artChain(id);
  let side = (o.side === "before" || o.side === "after") && chain ? o.side : selfSide(id, chain);
  const inParty = partyList().includes(id);
  const evo = d.evo ? M.units[d.evo.to] : null;
  const preId = DEX_REV[id] || null;
  const evoReq = d.evo ? d.evo.mats.map((m) => {
    const have = P.materials[m.id] || 0;
    return `<span class="evo-req ${have >= m.n ? "ok" : "no"}">${matIcon(m.id)}${esc(M.mats[m.id].name)} ${have}/${m.n}</span>`;
  }).join("") + (d.evo.units || []).map((m) => {
    const have = P.unitMap[m.id] ? 1 : 0;
    return `<span class="evo-req ${have >= m.n ? "ok" : "no"}">${esc(M.units[m.id].name)} ${have}/${m.n}</span>`;
  }).join("") + `<span class="evo-req gold">🪙 ${fmt(d.evo.gold)}</span>` : "";
  const shownArt = (sd) => (chain ? (sd === "before" ? chain.before : chain.after) : d);
  const s0 = shownArt(side);

  const heroLb = lbN(r);
  openModal(`<div class="udx" id="udx">
    <div class="udx-hero lb-${heroLb}" id="udx-hero" style="--lbcol:${ATTR_HEX[d.attr]}">
      <div class="udx-hero-bg" id="udx-hero-bg" style="background-image:url('${s0.art}')"></div>
      <div class="udx-aura"></div>
      <img class="udx-art" id="udx-art" src="${s0.art}" alt="${esc(d.name)} 일러스트" style="${tintCss(s0)}">
      ${lbFx(heroLb)}
      <div class="udx-fade"></div>
      <div class="udx-top">
        <span class="attr-badge big" style="background:${attrCircle(d.attr)}">${ATTR_KO[d.attr]}</span>
        <span class="udx-rar r-${d.rarity}">${d.rarity}<i>${rarityStars(d.rarity)}</i></span>
        <span class="udx-no">No.${dexNo(id)}</span>
        <button class="udx-lock ${r && r.locked ? "on" : ""}" data-x="lock"
          aria-label="${r && r.locked ? "잠금 해제" : "잠금"}">${r && r.locked ? "🔒" : "🔓"}</button>
        <button class="udx-x" data-x="close" aria-label="닫기">×</button>
      </div>
      <button class="udx-hero-tap" data-ud-viewer aria-label="일러스트 화면 가득 보기"></button>
      <div class="udx-bottom">
        <div class="udx-title">
          <b>${esc(d.name)}</b>
          <span>${esc(d.title)}</span>
          <em id="udx-cap">${chain ? (side === "before" ? "진화 전 일러스트" : "진화 후 일러스트") : (owned ? `Lv.${r.level}` : "미보유")}</em>
        </div>
        ${chain ? `<div class="udx-side">
          <button class="${side === "before" ? "on" : ""}" data-ud-side="before">진화 전</button>
          <button class="${side === "after" ? "on" : ""}" data-ud-side="after">진화 후</button>
        </div>` : ""}
        <span class="udx-zoom">⌕ 탭하여 크게</span>
      </div>
    </div>
    <div class="udx-panel" id="udx-panel">
      <div class="udx-tags">
        <span class="udx-tag role">${esc(d.roleKo)}</span>
        <span class="udx-tag">코스트 ${d.cost}</span>
        ${heroLb ? `<span class="udx-tag lb">한계돌파 +${heroLb}</span>` : ""}
        <span class="udx-tag">${esc(d.attr ? ATTR_KO[d.attr] + " 속성" : "")}</span>
        ${owned ? "" : '<span class="udx-tag warn">미보유</span>'}
        ${d.enemy ? '<span class="udx-tag">던전 출현</span>' : ""}
        ${inParty ? '<span class="udx-tag">편성 중</span>' : ""}
        ${r && r.locked ? '<span class="udx-tag">잠금</span>' : ""}
      </div>
      <div class="ud-stats">
        <div class="ud-stat"><span>HP</span><b>${fmt(owned ? r.hp : d.hp)}</b></div>
        <div class="ud-stat"><span>공격력</span><b>${fmt(owned ? r.atk : d.atk)}</b></div>
        <div class="ud-stat"><span>회복력</span><b>${fmt(owned ? r.rec : d.rec)}</b></div>
      </div>
      ${owned ? `<div class="ud-lv">Lv.${r.level}/${r.levelMax}${r.plus ? " +" + r.plus : ""}
        <div class="lvbar"><i style="width:${Math.min(100, (r.exp / r.nextExp) * 100)}%"></i></div>
        ${fmt(r.exp)}/${fmt(r.nextExp)}</div>` : `<div class="ud-lv dim">Lv.1 기준 기본 스탯 · 최대 Lv.${d.levelMax}</div>`}
      <div class="ud-sect"><b>액티브 스킬 · ${esc(d.skill.name)}</b>
        <p>${esc(d.skill.desc)} <span class="cd">(게이지 ${d.skill.cd})</span></p></div>
      <div class="ud-sect"><b>리더스킬</b><p>${esc(d.leader.name)} — ${esc(d.leader.desc)}</p></div>
      ${d.passive ? `<div class="ud-sect"><b>각성 · ${esc(d.passive.name)}</b><p>${esc(d.passive.desc)}</p></div>` : ""}
      ${d.enemy ? `<div class="ud-sect"><b>획득</b><p>던전 출현 적 캐릭터 — 스테이지 클리어 시 낮은 확률로 획득</p></div>` : ""}
      ${evo ? `<div class="ud-sect"><b>진화</b><div class="evo-line">${esc(d.title)} → <b style="color:#8a6414">${esc(evo.title)}</b> (${evo.rarity})</div>
        <div class="evo-reqs">${evoReq}</div></div>` : ""}
      ${preId ? `<div class="ud-sect"><b>진화 계보</b><div class="evo-line">${esc(M.units[preId].title)} → <b style="color:#8a6414">${esc(d.title)}</b></div></div>` : ""}
      <div class="udx-acts">
        <button class="btn" data-x="lock">${r && r.locked ? "잠금 해제" : "잠금"}</button>
        ${owned ? `<button class="btn" data-x="sell" ${inParty || (r && r.locked) ? "disabled" : ""}>매각 🪙${fmt(r.sellGold)}</button>` : ""}
        ${owned ? '<button class="btn" data-act="power">강화</button>' : ""}
        ${d.evo ? '<button class="btn primary" data-act="evo">진화 화면</button>' : '<button class="btn primary" data-x="close2">닫기</button>'}
      </div>
    </div>
  </div>`, "full");

  const setSide = (sd) => {
    side = sd;
    const u = shownArt(sd);
    const img = $("#udx-art");
    const bg = $("#udx-hero-bg");
    if (img) img.src = u.art;
    if (bg) bg.style.backgroundImage = `url('${u.art}')`;
    const cap = $("#udx-cap");
    if (cap) cap.textContent = sd === "before" ? "진화 전 일러스트" : "진화 후 일러스트";
    $$("#udx [data-ud-side]").forEach((b) => b.classList.toggle("on", b.dataset.udSide === sd));
  };
  $$("#modal-root [data-ud-side]").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    setSide(b.dataset.udSide);
  }));
  const vp = $("#modal-root [data-ud-viewer]");
  if (vp) vp.addEventListener("click", () => openArtViewer(id, { side }));

  $$("#modal-root [data-x], #modal-root [data-act]").forEach((b) => b.addEventListener("click", async (e) => {
    e.stopPropagation();
    const x = b.dataset.x || b.dataset.act;
    if (x === "close" || x === "close2") { closeModal(); return; }
    if (x === "power") { closeModal(); powerBase = id; go("power"); return; }
    if (x === "evo") { closeModal(); go("evo"); return; }
    if (!owned) { closeModal(); return; }
    try {
      if (x === "lock") {
        const res = await api("unit/lock", { method: "POST", body: JSON.stringify({ id, locked: !r.locked }) });
        applyProfile(res.profile);
        const sd = side;
        closeModal(); openUnitDetail(id, { side: sd });
      } else if (x === "sell") {
        const res = await api("unit/sell", { method: "POST", body: JSON.stringify({ id }) });
        applyProfile(res.profile);
        closeModal();
        toast(`${d.name} 매각 · 🪙 +${fmt(res.gold)}`);
      }
    } catch (er) { toast(er.message); }
  }));
}

/* ============================================================
   파워업 강화
   ============================================================ */
let powerBase = null;
let powerFodder = [];   // {kind:'mat'|'unit', id}
function matsStock(id) { return P.materials[id] || 0; }
function fodderExp(item) {
  if (item.kind === "mat") {
    const m = M.mats[item.id];
    if (!m || !m.exp) return 0;
    const base = powerBase ? M.units[powerBase] : null;
    return m.exp * (base && base.attr === m.attr ? 1.5 : 1);
  }
  const r = P.unitMap[item.id];
  const d = M.units[item.id];
  if (!r || !d) return 0;
  const base = powerBase ? M.units[powerBase] : null;
  return r.feedExp * (base && base.attr === d.attr ? 1.5 : 1);
}
function renderPower() {
  if (powerBase && !P.unitMap[powerBase]) powerBase = null;
  const bd = powerBase ? M.units[powerBase] : null;
  const br = powerBase ? P.unitMap[powerBase] : null;
  const pick = $("#power-pick");
  const show = (sel, on) => {
    const el = typeof sel === "string" ? $(sel) : sel;
    if (el) el.hidden = !on;
  };
  // 1) 베이스 선택 = 5열 몬스터 박스 그리드
  if (!bd) {
    show(pick, true);
    show("#power-base", false);
    show("#fodder-row", false);
    show("#power-preview", false);
    show("#power-btns", false);
    show("#btn-power-clear", false);
    const sub = $("#power-sub");
    if (sub) sub.textContent = `박스에서 베이스 캐릭터 선택 · 보유 ${ownedUnits().length}종`;
    const note = $("#power-note");
    if (note) note.textContent = "강화할 캐릭터를 탭하세요. 다음 화면에서 소재·캐릭터를 최대 5개까지 먹여 EXP를 얻습니다.";
    const list = ownedUnits().sort((a, b) => {
      const ra = RAR_STARS[b.def.rarity] - RAR_STARS[a.def.rarity];
      return ra || (b.level || 1) - (a.level || 1);
    });
    if (pick) {
      pick.innerHTML = list.map((u) => unitCard(u)).join("") || `<p class="foot-note">보유 캐릭터가 없습니다.</p>`;
      $$("#power-pick [data-unit]").forEach((b) => b.addEventListener("click", () => {
        if (lpSwallow()) return;
        powerBase = b.dataset.unit;
        powerFodder = [];
        renderPower();
      }));
    }
    return;
  }
  show(pick, false);
  show("#power-base", true);
  show("#fodder-row", true);
  show("#power-preview", true);
  show("#power-btns", true);
  show("#btn-power-clear", true);
  const sub2 = $("#power-sub");
  if (sub2) sub2.textContent = `${bd.name} 강화 · 재료 ${powerFodder.length}/5`;
  const note2 = $("#power-note");
  if (note2) note2.textContent = "재료 슬롯을 탭하면 소재·캐릭터 박스에서 선택합니다. 같은 속성 재료는 EXP 1.5배, 골드는 얻는 EXP의 절반만큼 소모됩니다.";
  $("#power-base").innerHTML = `<div class="pb-art"><img src="${bd.art}" alt=""></div>
       <div class="pb-body">
         <div class="pb-name">${esc(bd.name)} <em>${bd.rarity} ${bd.title}</em></div>
         <div class="pb-sub">${esc(bd.roleKo)} · 코스트 ${bd.cost} · Lv.${br.level}/${br.levelMax}${br.plus ? " +" + br.plus : ""}</div>
         <div class="pb-lv">EXP<div class="lvbar"><i style="width:${Math.min(100, (br.exp / br.nextExp) * 100)}%"></i></div>${fmt(br.exp)}/${fmt(br.nextExp)}</div>
         <div class="pb-stats"><span>HP ${fmt(br.hp)}</span><span>ATK ${fmt(br.atk)}</span><span>REC ${fmt(br.rec)}</span></div>
       </div>
       <button class="mini-btn" id="pb-change">변경</button>`;
  const ch = $("#pb-change");
  if (ch) ch.addEventListener("click", () => { powerBase = null; powerFodder = []; renderPower(); });
  const cl = $("#btn-power-clear");
  if (cl) cl.onclick = () => { powerBase = null; powerFodder = []; renderPower(); };

  $("#fodder-row").innerHTML = [0, 1, 2, 3, 4].map((i) => {
    const it = powerFodder[i];
    if (!it) return `<button class="fodder" data-fodder="${i}" aria-label="재료 슬롯 ${i + 1} · 재료 선택">
      <span class="fd-plus">+</span><span class="fd-hint">재료</span></button>`;
    const isMat = it.kind === "mat";
    const same = isMat ? (M.mats[it.id] || {}).attr === bd.attr : (M.units[it.id] || {}).attr === bd.attr;
    return `<button class="fodder filled ${same ? "same" : ""}" data-fodder="${i}" aria-label="재료 슬롯 ${i + 1} · 재료 변경">
      ${same ? '<i class="fd-x15">×1.5</i>' : ""}
      ${isMat ? matIcon(it.id) : `<img src="${M.units[it.id].art}" alt="">`}
      <span class="fd-n">${esc(isMat ? M.mats[it.id].short : M.units[it.id].name)}</span>
      <span class="fd-x" data-del="${i}" role="button" aria-label="빼기">×</span></button>`;
  }).join("");
  // 슬롯을 직접 탭하면 재료 선택 시트가 바로 열린다 (별도 재료 선택 버튼 없음)
  $$("#fodder-row [data-fodder]").forEach((b) => b.addEventListener("click", (ev) => {
    if (ev.target.closest("[data-del]")) return;
    pickFodder();
  }));
  $$("#fodder-row [data-del]").forEach((b) => b.addEventListener("click", (ev) => {
    ev.stopPropagation();
    powerFodder.splice(Number(b.dataset.del), 1);
    renderPower();
  }));

  if (!bd) {
    const stock = (kind) => M.matList.filter((m) => m.kind === kind)
      .reduce((a, m) => a + (P.materials[m.id] || 0), 0);
    $("#power-preview").innerHTML = `
      <div class="row"><span>베이스와 재료를 고르면 예상 EXP·골드가 표시됩니다</span><b></b></div>
      <div class="row"><span>보유 강화 소재</span><b>메탈 ${stock("metal")} · 킹 ${stock("king")}</b></div>
      <div class="row"><span>보유 골드</span><b>🪙 ${fmt(P.gold)}</b></div>`;
    $("#btn-power-go").disabled = true;
    return;
  }
  let total = 0;
  powerFodder.forEach((it) => { total += fodderExp(it); });
  total = Math.round(total);
  const gold = Math.round(total * 0.5);
  let lv = br ? br.level : 1;
  let need = 60 + 30 * lv;
  let rem = (br ? br.exp : 0) + total;
  const ups = [];
  const cap = bd ? bd.levelMax : 30;
  while (lv < cap && rem >= need) { rem -= need; lv++; ups.push(lv); need = 60 + 30 * lv; }
  const expPct = Math.min(100, (rem / need) * 100);
  const sameAttr = powerFodder.filter((it) => (it.kind === "mat"
    ? (M.mats[it.id] || {}).attr === bd.attr : (M.units[it.id] || {}).attr === bd.attr)).length;
  const bonusExp = Math.round(powerFodder.reduce((a, it) => a + fodderExp(it) / 1.5 * 0.5, 0));
  $("#power-preview").innerHTML = `
    <div class="row"><span>재료 ${powerFodder.length}/5</span><b>${bd ? esc(bd.name) : "-"}</b></div>
    <div class="row"><span>동속성 보너스</span><b class="${sameAttr ? "up" : ""}">${sameAttr ? `${sameAttr}개 ×1.5 (+${fmt(bonusExp)})` : "없음"}</b></div>
    <div class="row"><span>획득 EXP</span><b class="${total ? "up" : ""}">+${fmt(total)}</b></div>
    <div class="row"><span>소요 골드</span><b class="${gold > P.gold ? "warn" : ""}">🪙 ${fmt(gold)} (보유 ${fmt(P.gold)})</b></div>
    <div class="row"><span>레벨</span><b class="${ups.length ? "up" : ""}">Lv.${br ? br.level : "-"} → Lv.${lv}${ups.length ? ` (+${ups.length})` : ""}</b></div>
    <div class="row"><span>EXP 게이지</span><b>${Math.round(expPct)}%</b></div>`;
  const go = $("#btn-power-go");
  go.disabled = !bd || !powerFodder.length || gold > P.gold;
}

function pickPowerBase() {
  const list = ownedUnits().sort((a, b) => RAR_STARS[b.def.rarity] - RAR_STARS[a.def.rarity]);
  openModal(`<h3>베이스 캐릭터</h3><div class="sub">강화할 캐릭터를 고르세요</div>
    <div class="unit-grid box-grid">${list.map((u) => unitCard(u)).join("")}</div>
    <div class="btns"><button class="btn" data-x="close">닫기</button></div>`);
  $$("#modal-root [data-unit]").forEach((b) => b.addEventListener("click", () => {
    powerBase = b.dataset.unit;
    powerFodder = [];
    closeModal();
    renderPower();
  }));
  $("#modal-root [data-x=close]").addEventListener("click", closeModal);
}

function pickFodder() {
  if (!powerBase) { toast("베이스 캐릭터를 먼저 선택하세요."); return; }
  const base = M.units[powerBase];
  const party = partyList();
  const mats = M.matList.filter((m) => m.exp > 0 && matsStock(m.id) > 0);
  const units = ownedUnits().filter((u) => u.id !== powerBase && !party.includes(u.id) && !u.locked);
  openModal(`<h3>강화 재료</h3><div class="sub">최대 5개 · 같은 속성은 EXP 1.5배</div>
    <div class="mgroup-title">강화 소재</div>
    <div class="mat-grid" style="grid-template-columns:repeat(4,1fr)">
      ${mats.map((m) => `<button class="mat-cell" data-mat="${m.id}">${matIcon(m.id)}
        <b>${esc(m.name)}</b><span class="mat-exp">${fmt(m.exp)}${m.attr === base.attr ? " ×1.5" : ""}</span>
        <em>×${matsStock(m.id)}</em></button>`).join("") || '<p class="foot-note">보유한 강화 소재가 없습니다.</p>'}
    </div>
    <div class="mgroup-title">캐릭터</div>
    <div class="unit-grid box-grid">
      ${units.map((u) => `<button class="ugrid-card r-${u.def.rarity}" data-fu="${u.id}">
        <img src="${u.def.art}" alt="">
        <span class="ug-attr" style="background:${attrCircle(u.def.attr)}">${ATTR_KO[u.def.attr]}</span>
        <span class="ug-lv">Lv.${u.level} · ${fmt(u.feedExp)}${u.def.attr === base.attr ? " ×1.5" : ""}</span>
        <div class="ug-foot"><b>${esc(u.def.name)}</b><em>${u.def.rarity}</em></div>
      </button>`).join("")}
    </div>
    <div class="btns"><button class="btn primary" data-x="done">선택 완료</button></div>`);
  $$("#modal-root [data-mat]").forEach((b) => b.addEventListener("click", () => addFodder({ kind: "mat", id: b.dataset.mat })));
  $$("#modal-root [data-fu]").forEach((b) => b.addEventListener("click", () => addFodder({ kind: "unit", id: b.dataset.fu })));
  $("#modal-root [data-x=done]").addEventListener("click", () => { closeModal(); renderPower(); });
}
function addFodder(item) {
  if (powerFodder.length >= 5) { toast("재료는 최대 5개까지 넣을 수 있습니다."); return; }
  if (item.kind === "mat") {
    const used = powerFodder.filter((f) => f.kind === "mat" && f.id === item.id).length;
    if (used >= matsStock(item.id)) { toast("보유 수량을 넘었습니다."); return; }
  }
  if (powerFodder.some((f) => f.kind === "unit" && f.id === item.id)) { toast("이미 넣은 캐릭터입니다."); return; }
  powerFodder.push(item);
  const done = document.querySelector("#modal-root [data-x=done]");
  if (done) done.textContent = `선택 완료 (${powerFodder.length}/5)`;
}

async function doPowerup() {
  if (!powerBase || !powerFodder.length) return;
  try {
    const body = {
      base: powerBase,
      mats: powerFodder.filter((f) => f.kind === "mat").map((f) => f.id),
      units: powerFodder.filter((f) => f.kind === "unit").map((f) => f.id),
    };
    const r = await api("powerup", { method: "POST", body: JSON.stringify(body) });
    applyProfile(r.profile);
    powerFodder = [];
    openModal(`<h3>강화 완료</h3><div class="sub">${esc(M.units[powerBase].name)}</div>
      <div class="big">+${fmt(r.expGained)} EXP</div>
      <div class="rows">
        <div class="row"><span>레벨</span><b>${r.levelUps.length ? `+${r.levelUps.length} → Lv.${r.levelUps[r.levelUps.length - 1]}` : "변화 없음"}</b></div>
        <div class="row"><span>HP</span><b>${fmt(r.before.hp)} → ${fmt(r.after.hp)}</b></div>
        <div class="row"><span>공격력</span><b>${fmt(r.before.atk)} → ${fmt(r.after.atk)}</b></div>
        <div class="row"><span>회복력</span><b>${fmt(r.before.rec)} → ${fmt(r.after.rec)}</b></div>
        <div class="row"><span>소모 골드</span><b>🪙 ${fmt(r.gold)}</b></div>
      </div>
      <div class="btns"><button class="btn primary" data-x="ok">확인</button></div>`);
    $("#modal-root [data-x=ok]").addEventListener("click", () => { closeModal(); renderPower(); });
  } catch (e) { toast(e.message); }
}

/* ============================================================
   진화 합성
   ============================================================ */
/* ============================================================
   진화 합성 — 보유 캐릭터 전체 일람 + 재료 자동 세팅 + 획득처 안내
   ============================================================ */
function evoMissing(d) {
  const miss = [];
  if (!d || !d.evo) return miss;
  (d.evo.mats || []).forEach((m) => {
    const have = P.materials[m.id] || 0;
    if (have < m.n) miss.push({ kind: "mat", id: m.id, have, need: m.n });
  });
  (d.evo.units || []).forEach((m) => {
    const have = P.unitMap[m.id] ? 1 : 0;
    if (have < m.n) miss.push({ kind: "unit", id: m.id, have, need: m.n });
  });
  if (P.gold < d.evo.gold) miss.push({ kind: "gold", have: P.gold, need: d.evo.gold });
  return miss;
}
function evoStateOf(u) {
  const d = u.def || M.units[u.id];
  if (!d || !d.evo) return { state: "final", ready: false, miss: [] };
  const miss = evoMissing(d);
  return { state: miss.length ? "short" : "ready", ready: !miss.length, miss };
}
function evoReqChips(d, compact) {
  if (!d.evo) return "";
  const chips = (d.evo.mats || []).map((m) => {
    const have = P.materials[m.id] || 0;
    return `<button class="evo-req ${have >= m.n ? "ok" : "no"}" data-drop-kind="mat" data-drop-id="${m.id}" data-drop-need="${m.n}">
      ${matIcon(m.id)}${esc(M.mats[m.id].name)} <b>${have}/${m.n}</b></button>`;
  }).join("") + (d.evo.units || []).map((m) => {
    const have = P.unitMap[m.id] ? 1 : 0;
    return `<button class="evo-req ${have >= m.n ? "ok" : "no"}" data-drop-kind="unit" data-drop-id="${m.id}" data-drop-need="${m.n}">
      ${esc(M.units[m.id].name)} <b>${have}/${m.n}</b></button>`;
  }).join("") + `<button class="evo-req gold ${P.gold >= d.evo.gold ? "ok" : "no"}" data-drop-kind="gold" data-drop-id="gold" data-drop-need="${d.evo.gold}">
      🪙 <b>${fmt(P.gold)}/${fmt(d.evo.gold)}</b></button>`;
  return chips;
}
/* 캐릭터 박스와 같은 썸네일 그리드 셀 — 진화 상태만 점등/어둠으로 구분 */
function evoCardCell(u, st) {
  const d = u.def;
  const nd = d.evo ? M.units[d.evo.to] : null;
  const cls = st.ready ? "ready" : (st.state === "final" ? "final" : "short");
  const tag = st.ready ? "진화" : (st.state === "final" ? "MAX" : `부족 ${st.miss.length}`);
  const nextTxt = nd ? `${d.rarity}→${nd.rarity}` : d.rarity;
  const aria = st.ready ? `${d.name} 진화 가능` : (st.state === "final" ? `${d.name} 최종 진화` : `${d.name} 재료 ${st.miss.length}종 부족`);
  return `<button class="ugrid-card evo-cell ${cls} r-${d.rarity}" data-evo="${u.id}" aria-label="${esc(aria)}">
    <img src="${d.art}" alt="${esc(d.name)}">
    <span class="ec-dim"></span>
    <span class="ug-attr" style="background:radial-gradient(circle at 35% 30%,#ffffffcc,${ATTR_HEX[d.attr]} 62%,#00000066)">${ATTR_KO[d.attr]}</span>
    ${u.plus ? `<span class="ug-lb">+${u.plus}</span>` : ""}
    <span class="ec-st ${cls}">${tag}</span>
    <span class="ec-line"><i class="lv">Lv.${u.level || 1}</i></span>
    <span class="ug-foot"><b>${esc(d.name)}</b><em>${nextTxt}</em></span>
  </button>`;
}
function renderEvo() {
  const list = ownedUnits();
  const grid = $("#evo-grid");
  const sub = $("#evo-sub");
  const count = $("#evo-count");
  if (!list.length) {
    if (grid) grid.innerHTML = `<p class="foot-note">보유 캐릭터가 없습니다.</p>`;
    if (sub) sub.textContent = "보유 캐릭터가 없습니다";
    if (count) count.innerHTML = "";
    return;
  }
  const rank = { ready: 0, short: 1, final: 2 };
  const rows = list.map((u) => ({ u, st: evoStateOf(u) }))
    .sort((a, b) => (rank[a.st.state] - rank[b.st.state]) || (b.u.level || 1) - (a.u.level || 1));
  const readyN = rows.filter((r) => r.st.ready).length;
  const shortN = rows.filter((r) => r.st.state === "short").length;
  const finalN = rows.filter((r) => r.st.state === "final").length;
  if (sub) sub.textContent = `진화 가능 ${readyN}종 · 보유 ${rows.length}종 전체`;
  if (count) count.innerHTML = `<b>${readyN}</b><em>/${rows.length}</em>`;
  const tools = $("#evo-tools");
  if (tools) {
    tools.innerHTML = `<span class="evo-legend">
      <i class="lg ready">진화 가능 ${readyN}</i>
      <i class="lg short">재료 부족 ${shortN}</i>
      <i class="lg final">최종 ${finalN}</i>
    </span>`;
  }
  if (grid) grid.innerHTML = rows.map(({ u, st }) => evoCardCell(u, st)).join("");
  $$("#evo-grid [data-evo]").forEach((b) => b.addEventListener("click", () => {
    if (lpSwallow()) return;
    confirmEvo(b.dataset.evo);
  }));
  bindLongPress("#evo-grid [data-evo]", "evo");
}
function bindDropChips(scope) {
  $$(`${scope} [data-drop-kind]`).forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    openDropInfo(b.dataset.dropKind, b.dataset.dropId, Number(b.dataset.dropNeed || 0));
  }));
}

function confirmEvo(id) {
  const d = M.units[id];
  if (!d) return;
  const st = evoStateOf({ id, def: d });
  if (!d.evo) {
    openModal(`<h3>진화 합성</h3>
      <div class="sub">${esc(d.name)} · ${d.rarity}</div>
      <div class="evo-pair solo">
        <div class="ep-side"><span class="ep-art"><img src="${d.art}" alt=""></span>
          <b>${esc(d.name)}</b><em>${d.rarity} ${rarityStars(d.rarity)}</em></div>
      </div>
      <p class="evo-note">이 캐릭터는 최종 진화 단계입니다. 더 이상 진화할 수 없습니다.</p>
      <div class="btns"><button class="btn primary" data-x="no">닫기</button></div>`);
    const c = $("#modal-root [data-x=no]");
    if (c) c.addEventListener("click", closeModal);
    return;
  }
  const nd = M.units[d.evo.to];
  const slots = (d.evo.mats || []).map((m) => {
    const have = P.materials[m.id] || 0;
    const ok = have >= m.n;
    return `<button class="evo-slot ${ok ? "ok" : "no"}" data-drop-kind="mat" data-drop-id="${m.id}" data-drop-need="${m.n}">
      <span class="es-ico">${matIcon(m.id)}</span>
      <span class="es-name">${esc(M.mats[m.id].name)}</span>
      <span class="es-n">${have}<em>/${m.n}</em></span>
      ${ok ? '<span class="es-tag">보유</span>' : '<span class="es-tag miss">부족 · 획득처</span>'}
    </button>`;
  }).join("") + (d.evo.units || []).map((m) => {
    const have = P.unitMap[m.id] ? 1 : 0;
    const ok = have >= m.n;
    return `<button class="evo-slot ${ok ? "ok" : "no"}" data-drop-kind="unit" data-drop-id="${m.id}" data-drop-need="${m.n}">
      <span class="es-ico"><img src="${M.units[m.id].art}" alt=""></span>
      <span class="es-name">${esc(M.units[m.id].name)}</span>
      <span class="es-n">${have}<em>/${m.n}</em></span>
      ${ok ? '<span class="es-tag">보유</span>' : '<span class="es-tag miss">부족 · 획득처</span>'}
    </button>`;
  }).join("") + `<button class="evo-slot gold ${P.gold >= d.evo.gold ? "ok" : "no"}" data-drop-kind="gold" data-drop-id="gold" data-drop-need="${d.evo.gold}">
      <span class="es-ico gold-ico">🪙</span>
      <span class="es-name">골드</span>
      <span class="es-n">${fmt(P.gold)}<em>/${fmt(d.evo.gold)}</em></span>
      ${P.gold >= d.evo.gold ? '<span class="es-tag">보유</span>' : '<span class="es-tag miss">부족</span>'}
    </button>`;
  openModal(`<h3>진화 합성</h3>
    <div class="sub">${esc(d.name)} → ${esc(nd.title)}</div>
    <div class="evo-pair">
      <div class="ep-side"><span class="ep-art"><img src="${d.art}" alt=""></span>
        <b>${esc(d.name)}</b><em>${d.rarity} ${rarityStars(d.rarity)}</em></div>
      <div class="ep-arrow">➜</div>
      <div class="ep-side new"><span class="ep-art"><img src="${nd.art}" alt=""></span>
        <b>${esc(nd.name)}</b><em>${nd.rarity} ${rarityStars(nd.rarity)}</em></div>
    </div>
    <div class="evo-slot-hd"><b>필요 재료</b><span>부족한 재료를 탭하면 획득처를 보여줍니다</span></div>
    <div class="evo-slots">${slots}</div>
    <div class="rows">
      <div class="row"><span>등급</span><b>${d.rarity} → ${nd.rarity}</b></div>
      <div class="row"><span>공격력 (Lv.1 기준)</span><b>${fmt(d.atk)} → ${fmt(nd.atk)}</b></div>
      <div class="row"><span>HP</span><b>${fmt(d.hp)} → ${fmt(nd.hp)}</b></div>
      <div class="row"><span>리더스킬</span><b>${esc(nd.leader.name)}</b></div>
    </div>
    ${st.state === "short" ? `<p class="evo-note">부족한 재료 ${st.miss.length}종 · 재료를 탭해 획득처를 확인하세요.</p>` : ""}
    <div class="btns"><button class="btn" data-x="no">취소</button>
      <button class="btn primary" data-x="yes" ${st.ready ? "" : "disabled"}>${st.ready ? "진화한다" : "재료 부족"}</button></div>`);
  bindDropChips("#modal-root");
  $$("#modal-root [data-x]").forEach((b) => b.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (b.dataset.x === "no") { closeModal(); return; }
    if (b.disabled) return;
    closeModal();
    try {
      const r = await api("evolve", { method: "POST", body: JSON.stringify({ id }) });
      applyProfile(r.profile);
      openModal(`<div class="evo-done">
        <div class="evo-done-hd"><b>진화 성공!</b><span>${esc(r.before.title)} → ${esc(r.after.title)}</span></div>
        <button class="evo-hero r-${r.after.rarity}" data-evo-art="${r.after.id}">
          <span class="eh-bg" style="background-image:url('${r.after.art}')"></span>
          <img class="eh-art" src="${r.after.art}" alt="${esc(r.after.name)}">
          <span class="eh-fade"></span>
          <span class="eh-rar">${r.after.rarity} ${rarityStars(r.after.rarity)}</span>
          <span class="eh-name"><b>${esc(r.after.name)}</b><em>${esc(r.after.title)}</em></span>
          <span class="eh-zoom">⌕ 탭하여 크게</span>
        </button>
        <div class="evo-cmp">
          <span class="ec-old"><img src="${r.before.art}" alt=""><em>진화 전</em></span>
          <span class="ec-arrow">➜</span>
          <span class="ec-new"><img src="${r.after.art}" alt=""><em>진화 후</em></span>
          <span class="ec-txt">${r.before.rarity} → ${r.after.rarity}</span>
        </div>
        <div class="ud-stats">
          <div class="ud-stat"><span>HP</span><b>${fmt(r.before.hp)} → ${fmt(r.after.hp)}</b></div>
          <div class="ud-stat"><span>공격력</span><b>${fmt(r.before.atk)} → ${fmt(r.after.atk)}</b></div>
          <div class="ud-stat"><span>회복력</span><b>${fmt(r.before.rec)} → ${fmt(r.after.rec)}</b></div>
        </div>
        <div class="ud-sect"><b>${esc(r.after.skill.name)}</b><p>${esc(r.after.skill.desc)}</p></div>
        <div class="ud-sect"><b>리더스킬 · ${esc(r.after.leader.name)}</b><p>${esc(r.after.leader.desc)}</p></div>
        <div class="btns"><button class="btn primary" data-x="ok">확인</button></div>
      </div>`, "full");
      const ea = $("#modal-root [data-evo-art]");
      if (ea) ea.addEventListener("click", (ev) => { ev.stopPropagation(); openArtViewer(ea.dataset.evoArt); });
      $("#modal-root [data-x=ok]").addEventListener("click", () => { closeModal(); renderEvo(); });
    } catch (er) { toast(er.message); }
  }));
}

/* 재료 획득처 (던전 · 스테이지 드랍률) */
function dropSources(kind, id) {
  const rows = [];
  Object.values(M.stages || {}).forEach((s) => {
    const dr = (s.drops || []).find((x) => x.id === id && (kind === "unit" ? x.k === "unit" : x.k === "mat"));
    if (dr) rows.push({ s, dr, p: dr.rate ? dr.rate : 1 });
  });
  return rows.sort((a, b) => (b.p - a.p) || (a.s.floor - b.s.floor));
}
function openDropInfo(kind, id, need) {
  const isGold = kind === "gold" || id === "gold";
  if (isGold) {
    openModal(`<h3>골드 획득처</h3>
      <div class="sub">필요 🪙 ${fmt(need)} · 보유 🪙 ${fmt(P.gold)}</div>
      <div class="drop-list">
        <div class="drop-row"><span class="dr-attr">던전</span>
          <div class="dr-body"><b>모든 스테이지 클리어 보상</b><span>스테이지 · 랭크가 높을수록 많이 획득</span></div>
        </div>
        <div class="drop-row"><span class="dr-attr">미션</span>
          <div class="dr-body"><b>일일 · 주간 미션 · 7일 출석</b><span>기타 → 미션 · 출석</span></div>
        </div>
        <div class="drop-row"><span class="dr-attr">상점</span>
          <div class="dr-body"><b>골드 교환 (마법석 1 → 골드 5,000)</b><span>상점 → 진화 · 강화 소재</span></div>
          <button class="dr-go" data-shop="gold">이동</button>
        </div>
      </div>
      <div class="btns"><button class="btn primary" data-x="ok">닫기</button></div>`);
    bindDropNav();
    return;
  }
  const mini = kind === "mat" ? M.mats[id] : M.units[id];
  if (!mini) return;
  const have = kind === "mat" ? (P.materials[id] || 0) : (P.unitMap[id] ? 1 : 0);
  const src = dropSources(kind, id);
  const name = kind === "mat" ? mini.name : mini.name;
  openModal(`<h3>획득처 · ${esc(name)}</h3>
    <div class="sub">필요 ${need}개 · 보유 ${have}개</div>
    <div class="drop-list">
      ${src.map(({ s, dr, p }) => {
        const dn = (M.dmap[s.dungeon] || {}).name || s.dungeon;
        return `<div class="drop-row">
          <span class="dr-attr" style="color:${ATTR_HEX[s.attr]}">${ATTR_KO[s.attr]}</span>
          <div class="dr-body">
            <b>${esc(dn)} · ${esc(s.name)}</b>
            <span>스테이지 ${s.floor} · 스태미너 ${s.stamina} · 확률 ${Math.round(p * 100)}% · 1회 ${dr.n}개</span>
          </div>
          <button class="dr-go" data-stage-id="${s.id}" data-dungeon="${s.dungeon}">이동</button>
        </div>`;
      }).join("") || '<p class="foot-note">던전 드랍 정보가 없습니다.</p>'}
    </div>
    <p class="foot-note">상점 → 진화 · 강화 소재에서도 마법석으로 교환할 수 있습니다.</p>
    <div class="btns"><button class="btn" data-shop="mat">상점 열기</button>
      <button class="btn primary" data-x="ok">닫기</button></div>`);
  bindDropNav();
}
function bindDropNav() {
  $$("#modal-root [data-stage-id]").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    const d = b.dataset.dungeon;
    closeModal();
    curDungeon = d;
    stack = ["dungeon"];
    go("stages");
  }));
  $$("#modal-root [data-shop]").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    closeModal();
    go(b.dataset.shop === "gold" ? "shop-mat" : "shop-mat");
  }));
  const ok = $("#modal-root [data-x=ok]");
  if (ok) ok.addEventListener("click", closeModal);
}

/* ============================================================
   상점
   ============================================================ */
function renderShop() {
  $("#shop-sub").textContent = `마법석 ${fmt(P.gems)} · 골드 ${fmt(P.gold)}`;
  $("#shop-wallet").innerHTML = `
    <div class="wallet"><span>마법석</span><b>${fmt(P.gems)}</b></div>
    <div class="wallet gold"><span>골드</span><b>${fmt(P.gold)}</b></div>
    <div class="wallet stam"><span>스태미너</span><b>${P.stamina}/${P.staminaMax}</b></div>`;
  const full = P.stamina >= P.staminaMax;
  $("#shop-quick").innerHTML = `
    <button class="quick ${full ? "off" : ""}" data-q="stamina" ${full ? "disabled" : ""}>
      <span class="q-ico">${iconSvg("stamina")}</span><b>스태미너 전체 회복</b><em>💎 1${full ? " · 가득 참" : ""}</em></button>
    <button class="quick" data-q="slots">
      <span class="q-ico">${iconSvg("box")}</span><b>몬스터 박스 +5칸</b><em>💎 1 · ${P.slotsUsed}/${P.slots}</em></button>`;
  $$("#shop-quick [data-q]").forEach((b) => b.addEventListener("click", () => buyShop(b.dataset.q)));
}

function gemIcon() {
  return `<span class="mi"><svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M32 6l20 18-20 34L12 24z" fill="url(#mg-water)" stroke="#ffffff88" stroke-width="2"/>
    <path d="M32 6v52M12 24h40" stroke="#ffffff55" stroke-width="1.6"/></svg></span>`;
}
function renderShopGems() {
  $("#gem-list").innerHTML = M.gemPacks.map((p) => {
    const first = !(P.firstBuys || []).includes(p.id);
    const bonus = M.firstBonus[p.id] || 0;
    return `<div class="gem-card">
      <span class="gc-ico">${gemIcon()}</span>
      <div class="gc-body">
        <b>${esc(p.label)}</b>
        <span>${p.bonus ? `추가 +${p.bonus} · ` : ""}${p.gems + (first ? bonus : 0)}개 지급${first ? "" : " (보너스 사용됨)"}</span>
        ${first ? `<em class="gc-first">초회 +${bonus}</em>` : ""}
      </div>
      <button class="gc-buy" data-pack="${p.id}"><b>${fmt(p.price)}원</b><em>구매</em></button>
    </div>`;
  }).join("");
  $$("#gem-list [data-pack]").forEach((b) => b.addEventListener("click", () => confirmGem(b.dataset.pack)));
  const notice = $("#gem-notice");
  if (notice) notice.innerHTML = `<b>결제 고지</b>
    <p>· 마법석은 게임 내 재화이며 현금으로 환급되지 않습니다.</p>
    <p>· 확률형 아이템(소환)의 확률은 소환 화면 「확률 정보」에 상시 공개됩니다.</p>
    <p>· 초회 보너스는 패키지별 1회만 지급됩니다.</p>
    <p>· 현재 프로토타입은 모의 결제로, 실제 금액이 청구되지 않습니다.</p>
    <p>· 정식 출시 시 Google Play 결제 정책(청약철회·환불)이 적용됩니다.</p>`;
}

function confirmGem(packId) {
  const p = M.gemPacks.find((x) => x.id === packId);
  if (!p) return;
  const first = !(P.firstBuys || []).includes(p.id);
  const bonus = first ? (M.firstBonus[p.id] || 0) : 0;
  openModal(`<h3>마법석 구매</h3>
    <div class="sub">${esc(p.label)} · ₩ ${fmt(p.price)}</div>
    <div class="rows">
      <div class="row"><span>상품</span><b>${esc(p.label)}</b></div>
      <div class="row"><span>지급 마법석</span><b>${p.gems}</b></div>
      ${bonus ? `<div class="row"><span>초회 보너스</span><b>+${bonus}</b></div>` : ""}
      <div class="row"><span>합계</span><b>${p.gems + bonus}</b></div>
      <div class="row"><span>결제 금액</span><b>₩ ${fmt(p.price)}</b></div>
    </div>
    <p class="foot-note" style="text-align:center">프로토타입 모의 결제입니다. 실제 금액이 청구되지 않습니다.</p>
    <div class="btns"><button class="btn" data-x="no">취소</button>
      <button class="btn primary" data-x="yes">결제하고 받기</button></div>`);
  $$("#modal-root [data-x]").forEach((b) => b.addEventListener("click", async () => {
    closeModal();
    if (b.dataset.x !== "yes") return;
    try {
      const r = await api("shop/buy_gems", { method: "POST", body: JSON.stringify({ pack: packId }) });
      applyProfile(r.profile);
      renderShopGems();
      toast(`마법석 +${r.total} 지급되었습니다`);
    } catch (e) { toast(e.message); }
  }));
}

function shopItemHtml(item) {
  const price = item.price.gems ? `💎 ${item.price.gems}` : `🪙 ${fmt(item.price.gold)}`;
  return `<div class="shop-item">
    <span class="si-ico">${item.attr ? matIcon(attrMatFor(item, shopAttr)) : iconSvg(item.icon)}</span>
    <div class="si-body"><b>${esc(item.name)}</b><span>${esc(item.desc)}</span></div>
    <button class="si-buy" data-item="${item.id}">${price}</button>
  </div>`;
}
function attrMatFor(item, attr) {
  const a = attr || "fire";
  const map = { rune: "rune_", spirit: "spirit_", evostarter: "rune_", enhpack: "king_" };
  return (map[item.id] || "rune_") + a;
}
function iconSvg(kind) {
  if (kind === "stamina") return `<span class="mi"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#d9b8ff" stroke-width="1.7"><path d="M13 3L6 13h4l-1 8 7-10h-4z"/></svg></span>`;
  if (kind === "box") return `<span class="mi"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#ffdf9a" stroke-width="1.6"><path d="M3 8l9-4 9 4-9 4z"/><path d="M3 8v8l9 4 9-4V8"/></svg></span>`;
  if (kind === "gold") return `<span class="mi"><svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="8" fill="#e8b93c"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="#8a6414" stroke-width="1.6"/></svg></span>`;
  return `<span class="mi"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#ffdf9a" stroke-width="1.6"><circle cx="12" cy="12" r="8"/></svg></span>`;
}

let shopAttr = "fire";
function shopItemRow(it, extra) {
  const price = it.price.gems ? `💎 ${it.price.gems}` : `🪙 ${fmt(it.price.gold)}`;
  return `<div class="shop-item">
    <span class="si-ico">${it.attr ? matIcon(attrMatFor(it, shopAttr)) : iconSvg(it.icon)}</span>
    <div class="si-body"><b>${esc(it.name)}</b><span>${esc(extra || it.desc)}</span></div>
    <button class="si-buy" ${extra ? "disabled" : `data-item="${it.id}"`}>${price}</button>
  </div>`;
}
function renderShopStam() {
  const pct = P.staminaMax ? Math.round((P.stamina / P.staminaMax) * 100) : 0;
  $("#shop-stam-sub").textContent = `스태미너 ${P.stamina}/${P.staminaMax} · 3분당 1 회복`;
  const hero = $("#shop-stam-hero");
  if (hero) hero.innerHTML = `<div class="stam-big"><b>${P.stamina}</b><em>/ ${P.staminaMax}</em></div>
    <div class="stam-bar"><i style="width:${pct}%"></i></div>
    <div class="stam-meta">다음 회복까지 ${mmss(P.nextRegenIn)} · 가득 참까지 ${mmss((P.staminaMax - P.stamina) * (P.regenSec || 180))}</div>`;
  const it = M.shopById.stamina;
  const full = P.stamina >= P.staminaMax;
  $("#shop-stam").innerHTML = shopItemRow(it, full ? "이미 가득 찼습니다" : `최대치까지 회복 (${P.staminaMax - P.stamina} 회복)`)
    + (M.shopById.goldx ? shopItemRow(M.shopById.goldx) : "");
  bindShopBuy("#shop-stam");
}
function renderShopSlots() {
  $("#shop-slots-sub").textContent = `슬롯 ${P.slotsUsed}/${P.slots} 사용 중 · 최대 ${(M.const && M.const.slotMax) || 300}`;
  const hero = $("#shop-slots-hero");
  if (hero) {
    const pct = P.slots ? Math.round((P.slotsUsed / P.slots) * 100) : 0;
    hero.innerHTML = `<div class="slot-big"><b>${P.slotsUsed}</b><em>/ ${P.slots}</em></div>
      <div class="stam-bar slot"><i style="width:${pct}%"></i></div>
      <div class="stam-meta">${P.slots >= ((M.const && M.const.slotMax) || 300) ? "최대 확장 완료" : `확장 시 +${(M.const && M.const.slotStep) || 5}칸`}</div>`;
  }
  const it = M.shopById.slots;
  const maxed = P.slots >= ((M.const && M.const.slotMax) || 300);
  $("#shop-slots").innerHTML = shopItemRow(it, maxed ? "최대 확장 완료" : `보유 슬롯 +${(M.const && M.const.slotStep) || 5}칸 (${P.slots} → ${Math.min((M.const && M.const.slotMax) || 300, P.slots + ((M.const && M.const.slotStep) || 5))})`);
  bindShopBuy("#shop-slots");
}

function renderShopMat() {
  $("#shop-attrs").innerHTML = ATTR_ORDER.slice(0, 5).map((a) =>
    `<button class="chip ${shopAttr === a ? "on" : ""}" data-a="${a}">${ATTR_KO[a]}</button>`).join("");
  $$("#shop-attrs [data-a]").forEach((b) => b.addEventListener("click", () => { shopAttr = b.dataset.a; renderShopMat(); }));
  const items = M.shop.filter((s) => s.attr);
  $("#shop-mat").innerHTML = items.map((it) => {
    const price = it.price.gems ? `💎 ${it.price.gems}` : `🪙 ${fmt(it.price.gold)}`;
    return `<div class="shop-item">
      <span class="si-ico">${matIcon(attrMatFor(it, shopAttr))}</span>
      <div class="si-body"><b>${esc(it.name)}</b><span>${esc(it.desc)}</span></div>
      <button class="si-buy" data-item="${it.id}">${price}</button>
    </div>`;
  }).join("");
  bindShopBuy("#shop-mat");
}

function bindShopBuy(sel) {
  $$(sel + " [data-item]").forEach((b) => b.addEventListener("click", () => buyShop(b.dataset.item)));
}
async function buyShop(itemId) {
  const item = M.shopById[itemId];
  if (!item) return;
  const price = item.price.gems ? `💎 ${item.price.gems}` : `🪙 ${fmt(item.price.gold)}`;
  openModal(`<h3>${esc(item.name)}</h3><div class="sub">${esc(item.desc)}</div>
    <div class="rows"><div class="row"><span>가격</span><b>${price}</b></div>
    ${item.attr ? `<div class="row"><span>속성</span><b>${ATTR_KO[shopAttr]}</b></div>` : ""}</div>
    <div class="btns"><button class="btn" data-x="no">취소</button>
      <button class="btn primary" data-x="yes">구매</button></div>`);
  $$("#modal-root [data-x]").forEach((b) => b.addEventListener("click", async () => {
    closeModal();
    if (b.dataset.x !== "yes") return;
    try {
      const r = await api("shop/buy", { method: "POST", body: JSON.stringify({ item: itemId, attr: shopAttr }) });
      applyProfile(r.profile);
      rerender();
      toast(`${item.name} 구매 완료`);
    } catch (e) { toast(e.message); }
  }));
}

function askExpandSlots(msg) {
  openModal(`<h3>박스 확장</h3><div class="sub">${msg || ""}</div>
    <div class="rows">
      <div class="row"><span>현재 슬롯</span><b>${P.slots}</b></div>
      <div class="row"><span>확장 후</span><b>${Math.min(300, P.slots + 5)} (+5)</b></div>
      <div class="row"><span>필요 마법석</span><b>💎 1</b></div>
    </div>
    <div class="btns"><button class="btn" data-x="no">닫기</button>
      <button class="btn primary" data-x="yes">확장하기</button></div>`);
  $$("#modal-root [data-x]").forEach((b) => b.addEventListener("click", async () => {
    closeModal();
    if (b.dataset.x !== "yes") return;
    try {
      const r = await api("slots/expand", { method: "POST", body: "{}" });
      applyProfile(r.profile);
      toast(`슬롯 +${r.added} 확장 (${r.slots}칸)`);
    } catch (e) { toast(e.message); }
  }));
}

/* ============================================================
   소환
   ============================================================ */
let gachaBusy = false;
let gachaBanner = 0;
function curBanner() {
  const list = M.banners || [];
  return list[gachaBanner] || list[0] || null;
}
function renderGacha() {
  const b = curBanner();
  const cost1 = b ? b.cost : (M.cost.single || 5);
  const cost10 = b ? b.cost10 : (M.cost.ten || 45);
  $("#gacha-gems").textContent = `마법석 ${fmt(P.gems)}`;
  const tabs = $("#gacha-banners");
  if (tabs) {
    tabs.innerHTML = (M.banners || []).map((x, i) => `<button class="chip ${i === gachaBanner ? "on" : ""}" data-banner="${i}">
      ${esc(x.name)} <em>${esc(x.tag || "")}</em></button>`).join("");
    $$("#gacha-banners [data-banner]").forEach((el) => el.addEventListener("click", () => {
      gachaBanner = Number(el.dataset.banner);
      renderGacha();
    }));
  }
  if (b) {
    const img = $("#gacha-banner-img");
    if (img) { img.src = b.art; img.alt = b.pick; }
    const tag = $("#gacha-banner-tag");
    if (tag) tag.textContent = b.name;
    const pick = $("#gacha-banner-pick");
    if (pick) pick.textContent = b.pick;
    const sub = $("#gacha-banner-sub");
    if (sub) sub.textContent = b.pickSub;
    const desc = $("#gacha-banner-desc");
    if (desc) desc.textContent = b.desc;
  }
  const r = b ? b.rates : M.rates;
  const gradeTxt = Object.keys(r || {}).sort((x, y) => ({ UR: 0, SSR: 1, SR: 2, R: 3 }[x] - { UR: 0, SSR: 1, SR: 2, R: 3 }[y]))
    .map((k) => `${k} ${r[k]}%`).join(" · ");
  $("#rates").innerHTML = `<b>확률</b> · ${gradeTxt} (합계 100%)<br>
    ${esc((b && b.desc) || "")}<br>
    중복 유닛은 한계돌파(+1, 최대 +4)로 전환되고, <b>+4를 넘는 중복은 마법석·골드로 환급</b>됩니다. 신규 유닛이 박스 슬롯을 차지합니다.<br>
    픽업 확률 보정은 없으며, 자세한 캐릭터별 확률은 위 「확률 정보」에서 확인하세요.`;
  const fb = $("#btn-pull-free");
  fb.disabled = !P.freePull || gachaBusy;
  fb.querySelector("em").textContent = P.freePull ? `무료 · 하루 1회 · ${b ? b.name : ""}` : "오늘 사용 완료";
  $("#btn-pull1").disabled = P.gems < cost1 || gachaBusy;
  $("#btn-pull10").disabled = P.gems < cost10 || gachaBusy;
  $("#btn-pull1").querySelector("em").textContent = `마법석 ${cost1}`;
  $("#btn-pull10").querySelector("em").textContent = `마법석 ${cost10} · SR 이상 1장 보장`;
}

async function doPull(count, free) {
  if (gachaBusy) return;
  const b = curBanner();
  gachaBusy = true;
  renderGacha();
  try {
    const r = await api("gacha", { method: "POST", body: JSON.stringify({ count, free: !!free, banner: b ? b.id : "standard" }) });
    applyProfile(r.profile);
    showPull(r.results);
  } catch (e) {
    const d = e.data || {};
    if (d.needSlots) askExpandSlots("몬스터 박스가 가득 찼습니다.<br>소환하려면 슬롯을 확장하세요.");
    else toast(e.message);
  } finally {
    gachaBusy = false;
    renderGacha();
  }
}

function showPull(results) {
  const order = { UR: 4, SSR: 3, SR: 2, R: 1 };
  const sorted = results.slice().sort((a, b) => order[M.units[b.id].rarity] - order[M.units[a.id].rarity]);
  const best = sorted[0];
  const rest = sorted.slice(1);
  const artOf = (id) => M.units[id];
  const bu = artOf(best.id);
  const refundSum = results.reduce((acc, r) => {
    if (!r.refund) return acc;
    acc.gems += r.refund.gems || 0; acc.gold += r.refund.gold || 0; return acc;
  }, { gems: 0, gold: 0 });
  const refundLine = (refundSum.gems || refundSum.gold)
    ? `<p class="refund-note">한계돌파 +4 초과 중복 환급 — ${refundSum.gems ? `💎 ${refundSum.gems} ` : ""}${refundSum.gold ? `🪙 ${fmt(refundSum.gold)}` : ""}</p>`
    : "";
  const heroHtml = `<button class="pull-hero r-${bu.rarity}" data-pull-unit="${best.id}">
      <span class="ph-bg" style="background-image:url('${bu.art}')"></span>
      <img class="ph-art" src="${bu.art}" alt="${esc(bu.name)}">
      <span class="ph-fade"></span>
      <span class="ph-tag">${bu.rarity}</span>
      ${best.isNew ? '<span class="ph-new">NEW</span>'
        : best.overflow ? '<span class="ph-dupe refund">＋4 초과 환급</span>'
        : `<span class="ph-dupe">+${best.plus}</span>`}
      <span class="ph-name"><b>${esc(bu.name)}</b><em>${esc(bu.title)}</em></span>
      <span class="ph-zoom">⌕ 탭하여 크게</span>
    </button>`;
  const restHtml = rest.length ? `<div class="pull-grid ${rest.length >= 7 ? "dense" : ""}">${rest.map((r, i) => {
    const u = artOf(r.id);
    const cls = u.rarity === "SSR" || u.rarity === "UR" ? "ssr" : u.rarity === "SR" ? "sr" : "";
    return `<button class="pull-card ${cls}" data-pull-unit="${r.id}" style="animation-delay:${i * 40}ms">
      <img src="${u.art}" alt="${esc(u.name)}">
      <span class="pl-tag">${u.rarity}</span>
      ${r.isNew ? '<span class="pl-new">NEW</span>'
        : r.overflow ? '<span class="pl-dupe refund">환급</span>' : `<span class="pl-dupe">+${r.plus}</span>`}
      <span class="pl-name">${esc(u.name)}</span></button>`;
  }).join("")}</div>` : "";
  openModal(`<div class="pull-sheet">
    <h3>소환 결과</h3><div class="sub">${results.length}명의 수호자가 응답했습니다</div>
    ${heroHtml}
    ${restHtml}
    ${refundLine}
    <div class="btns"><button class="btn primary" data-x="ok">확인</button></div>
  </div>`, "full");
  $$("#modal-root [data-pull-unit]").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    openArtViewer(b.dataset.pullUnit);
  }));
  $("#modal-root [data-x=ok]").addEventListener("click", () => { closeModal(); updateBadges(); });
}

/* ============================================================
   확률 정보 (확률형 아이템 제공 비율) — 게임산업진흥법 대응
   ============================================================ */
let RATE_DATA = null;
let rateBanner = 0, rateProduct = 0;
async function openRateInfo(bi, pi) {
  try {
    if (!RATE_DATA) RATE_DATA = await api("gacha/rates");
  } catch (e) { toast(e.message); return; }
  const banners = RATE_DATA.banners || [];
  rateBanner = bi == null ? rateBanner : Math.max(0, Math.min(bi, banners.length - 1));
  const prods = (banners[rateBanner] || {}).products || [];
  rateProduct = pi == null ? Math.min(rateProduct, Math.max(0, prods.length - 1)) : Math.max(0, Math.min(pi, prods.length - 1));
  paintRateInfo();
}
function rateGradeTable(grades) {
  return `<table class="rt-table">
    <thead><tr><th>등급</th><th>확률</th><th>등장</th><th>1종당</th></tr></thead>
    <tbody>${(grades || []).map((g) => `<tr data-grade-row="${g.rarity}">
      <td><b class="rt-rar r-${g.rarity}">${g.rarity}</b></td>
      <td><b data-grade-pct="${g.pct.toFixed(2)}">${g.pct.toFixed(2)}%</b></td>
      <td>${g.count}종</td>
      <td>${g.perUnitPct.toFixed(2)}%</td>
    </tr>`).join("")}</tbody>
    <tfoot><tr><td>합계</td><td><b data-grade-total="${(grades || []).reduce((a, g) => a + g.pct, 0).toFixed(2)}">${(grades || []).reduce((a, g) => a + g.pct, 0).toFixed(2)}%</b></td><td colspan="2"></td></tr></tfoot>
  </table>`;
}
function rateUnitList(units) {
  const order = ["UR", "SSR", "SR", "R"];
  return `<div class="rt-units">${order.map((rar) => {
    const list = (units || []).filter((u) => u.rarity === rar);
    if (!list.length) return "";
    return `<div class="rt-grp"><div class="rt-grp-hd"><span class="rt-rar r-${rar}">${rar}</span>
        <em>${list.length}종 · 각 ${list[0].pct.toFixed(2)}%</em></div>
      ${list.map((u) => `<div class="rt-u" data-unit-pct="${u.pct.toFixed(2)}" data-unit-id="${u.id}">
        <img src="${u.art}" alt="">
        <span class="rt-u-name">${esc(u.name)}<em>${esc(u.title)}</em></span>
        <span class="rt-u-attr" style="color:${ATTR_HEX[u.attr]}">${ATTR_KO[u.attr]}</span>
        <b class="rt-u-pct">${u.pct.toFixed(2)}%</b>
      </div>`).join("")}</div>`;
  }).join("")}</div>`;
}
function rateTotalOf(units) {
  return Math.round((units || []).reduce((a, u) => a + Math.round(u.pct * 100), 0)) / 100;
}
function paintRateInfo() {
  const R = RATE_DATA || {};
  const banners = R.banners || [];
  const b = banners[rateBanner] || {};
  const prods = b.products || [];
  const p = prods[rateProduct] || {};
  const units = p.units || [];
  const total = rateTotalOf(units);
  openModal(`<div class="rt-sheet">
    <div class="rt-hd">
      <h3>확률 정보 · 제공 비율</h3>
      <div class="sub">소환(확률형 아이템) · 최종 갱신 ${esc(R.updated || M.today || "")} · ${esc(b.name || "")}</div>
    </div>
    <div class="rt-banners">${banners.map((x, i) => `<button class="${i === rateBanner ? "on" : ""}" data-rt-banner="${i}">
        ${esc(x.name)}</button>`).join("")}</div>
    <div class="rt-tabs">${prods.map((x, i) => `<button class="${i === rateProduct ? "on" : ""}" data-rt-tab="${i}">
        ${esc(x.name)} <em>마법석 ${x.cost}</em></button>`).join("")}</div>
    <div class="rt-body">
      <div class="rt-sec">
        <div class="rt-sec-hd"><b>① 등급별 확률</b><span>같은 등급 안에서는 모든 캐릭터 균등</span></div>
        ${rateGradeTable(p.grades)}
      </div>
      <div class="rt-sec">
        <div class="rt-sec-hd"><b>② 캐릭터별 확률</b><span>${units.length}종</span></div>
        ${rateUnitList(units)}
      </div>
      <div class="rt-total"><span>캐릭터별 확률 합계</span><b data-rate-total="${total.toFixed(2)}">${total.toFixed(2)}%</b></div>
      ${p.guarantee ? `<div class="rt-sec rt-guar">
        <div class="rt-sec-hd"><b>③ 10번째 소환 보장</b><span>발동 ${p.guarantee.triggerPct.toFixed(2)}%</span></div>
        <p class="rt-note">${esc(p.guarantee.desc)}</p>
        ${rateGradeTable(p.guarantee.grades)}
        <div class="rt-total"><span>보장 소환 확률 합계</span><b>${rateTotalOf(p.guarantee.units).toFixed(2)}%</b></div>
      </div>` : ""}
      <p class="rt-note">${esc(p.note || "")}</p>
      <p class="rt-note dim">표시값은 소수점 둘째 자리에서 반올림 보정되어 합계가 100.00%에 맞춰집니다. 확률은 서버 소환 로직(${esc(R.source || "app.py")})에서 계산됩니다.</p>
    </div>
    <div class="btns"><button class="btn primary" data-x="ok">확인</button></div>
  </div>`, "full");
  $$("#modal-root [data-rt-banner]").forEach((el) => el.addEventListener("click", (e) => {
    e.stopPropagation();
    openRateInfo(Number(el.dataset.rtBanner), rateProduct);
  }));
  $$("#modal-root [data-rt-tab]").forEach((el) => el.addEventListener("click", (e) => {
    e.stopPropagation();
    openRateInfo(rateBanner, Number(el.dataset.rtTab));
  }));
  const ok = $("#modal-root [data-x=ok]");
  if (ok) ok.addEventListener("click", closeModal);
}

/* ============================================================
   시스템 설정 (연출 · 진동 · 상성표)
   ============================================================ */
const SET_KEY = "arcana.settings";
const SETTINGS = { fx: true, vibe: true };
function applySettings() {
  document.documentElement.classList.toggle("no-fx", !SETTINGS.fx);
}
function loadSettings() {
  try {
    const raw = localStorage.getItem(SET_KEY);
    if (raw) Object.assign(SETTINGS, JSON.parse(raw));
  } catch (e) { /* 기본값 유지 */ }
  applySettings();
}
function saveSettings() {
  try { localStorage.setItem(SET_KEY, JSON.stringify(SETTINGS)); } catch (e) { /* noop */ }
  applySettings();
}
function renderSettings() {
  const T = I18N.t;
  const rows = [
    { k: "fx", name: T("연출 효과"), desc: T("카드·모달 애니메이션과 일러스트 전환 연출"), on: SETTINGS.fx },
    { k: "vibe", name: T("진동"), desc: T("길게 누르기·주요 동작에서 짧게 진동 (지원 기기)"), on: SETTINGS.vibe },
  ];
  const langBox = `<div class="set-lang">
      <div class="sl-hd"><b>${T("언어")}</b><em>${T("언어를 바꾸면 화면 전체가 바로 바뀝니다")}</em></div>
      <div class="sl-row">${I18N.codes.map((c) =>
        `<button class="sl-btn ${c === I18N.lang ? "on" : ""}" data-lang="${c}" data-i18n-skip="1" aria-pressed="${c === I18N.lang}">${I18N.label[c]}</button>`).join("")}</div>
    </div>`;
  $("#set-list").innerHTML = langBox + `<button class="set-row acct" data-acct="1">
      <span class="set-body"><b>${T("계정")} · ${ACCOUNT.username ? esc(ACCOUNT.username) : T("게스트")}</b>
      <em>${ACCOUNT.username ? T("로그인됨 · 이 계정의 세이브로 플레이 중") : T("회원가입·로그인하면 다른 기기에서도 이어서 플레이")}</em></span>
      <span class="sr-go">›</span></button>` + rows.map((r) => `<button class="set-row" data-set="${r.k}">
      <span class="set-body"><b>${r.name}</b><em>${r.desc}</em></span>
      <span class="switch ${r.on ? "on" : ""}"><i></i></span>
    </button>`).join("") + `<button class="set-row" data-set-title="1">
      <span class="set-body"><b>${T("타이틀 화면 다시 보기")}</b><em>${T("오프닝 타이틀 화면을 다시 열어 시작 화면부터 확인")}</em></span>
      <span class="sr-go">›</span></button>
    <button class="set-row" data-set-go="help">
      <span class="set-body"><b>${T("도움말 · 전투 규칙")}</b><em>${T("한 붓 드래그 · 콤보 · 리더스킬 · 드롭 매치 충전 · 강화/진화 방법")}</em></span>
      <span class="sr-go">›</span></button>
    <button class="set-row" data-set-go="help">
      <span class="set-body"><b>${T("속성 상성표")}</b><em>${T("불·물·나무·빛·어둠 상성 배율 전체 보기")}</em></span>
      <span class="sr-go">›</span></button>`;
  $$("#set-list [data-lang]").forEach((b) => b.addEventListener("click", () => I18N.setLang(b.dataset.lang)));
  $$("#set-list [data-set]").forEach((b) => b.addEventListener("click", () => {
    SETTINGS[b.dataset.set] = !SETTINGS[b.dataset.set];
    saveSettings();
    renderSettings();
    toast(`${b.dataset.set === "fx" ? T("연출 효과") : T("진동")} ${SETTINGS[b.dataset.set] ? T("켜짐") : T("꺼짐")}`);
  }));
  const titleRow = $("#set-list [data-set-title]");
  if (titleRow) titleRow.addEventListener("click", () => { showTitleScreen(); });
  $$("#set-list [data-set-go]").forEach((g) => g.addEventListener("click", () => go(g.dataset.setGo)));
  const accRow = $("#set-list [data-acct]");
  if (accRow) accRow.addEventListener("click", openAccountSheet);
  const attrs = ATTR_ORDER.slice(0, 5);
  $("#aff-table").innerHTML = `<div class="aff-title">공격 속성 ↓ / 방어 속성 →</div>
    <table class="aff-matrix"><thead><tr><th></th>${attrs.map((a) => `<th style="color:${ATTR_HEX[a]}">${ATTR_KO[a]}</th>`).join("")}</tr></thead>
    <tbody>${attrs.map((r) => `<tr><th style="color:${ATTR_HEX[r]}">${ATTR_KO[r]}</th>${attrs.map((c) => {
      const m = affinity(r, c);
      const cls = m >= 1.99 ? "weak" : m > 1.02 ? "plus" : m < 0.98 ? "resist" : "";
      return `<td class="${cls}">${m === 1 ? "1" : m + "x"}</td>`;
    }).join("")}</tr>`).join("")}</tbody></table>
    <p class="foot-note">2x = 약점(상성 우위) · 1.2x = 빛↔불·물·나무 · 0.5x = 상성 열세. 회복(하트)은 상성 없음.</p>`;
  const v = $("#set-version");
  if (v) v.textContent = `아르카나 사가 : 성역의 수호자 · client v6 · master v${M.version || 3} · 도감 ${(M.unitList || []).length}종 · 계정 ${ACCOUNT.username ? ACCOUNT.username : "게스트"} · 저장 데이터는 서버(SQLite)에 유지됩니다.`;
}

/* ============================================================
   계정 (회원가입 · 로그인 · 로그아웃 · 계정 전환)
   ============================================================ */
function openAccountSheet() {
  const on = !!ACCOUNT.username;
  openModal(`<h3>계정</h3>
    <div class="sub">${on ? `${esc(ACCOUNT.username)} 계정으로 플레이 중` : "게스트 · 이 기기의 세이브로 플레이 중"}</div>
    <div class="rows">
      <div class="row"><span>모드</span><b>${on ? "계정" : "게스트"}</b></div>
      <div class="row"><span>보유 캐릭터</span><b>${P.slotsUsed}종</b></div>
    </div>
    <div class="btns">
      ${on
        ? `<button class="btn" data-x="join">다른 계정 만들기</button>
           <button class="btn" data-x="login">계정 전환</button>
           <button class="btn primary" data-x="out">로그아웃</button>`
        : `<button class="btn" data-x="login">로그인</button>
           <button class="btn primary" data-x="join">회원가입</button>`}
    </div>
    <p class="foot-note">${on
      ? "로그아웃하면 이 기기의 게스트 세이브로 돌아갑니다. 계정 세이브는 서버에 그대로 남습니다."
      : "가입할 때 「이 기기 세이브 이어받기」를 고르면 지금 캐릭터·재화·던전 기록이 그대로 계정으로 옮겨집니다."}</p>`);
  $$("#modal-root [data-x]").forEach((b) => b.addEventListener("click", () => {
    const x = b.dataset.x;
    if (x === "login" || x === "join") { accountForm(x); return; }
    if (x === "out") { doLogout(); }
  }));
}

function accountForm(mode) {
  const join = mode === "join";
  openModal(`<h3>${join ? "회원가입" : "로그인"}</h3>
    <div class="sub">${join ? "아이디와 비밀번호만 있으면 됩니다" : "계정으로 로그인해 이어서 플레이"}</div>
    <div class="acct-form">
      <label>아이디<input id="acct-id" maxlength="20" autocomplete="username" autocapitalize="off"
        placeholder="영문 소문자·숫자·밑줄 3~20자"></label>
      <label>비밀번호<input id="acct-pw" type="password" maxlength="64" autocomplete="${join ? "new-password" : "current-password"}"
        placeholder="6자 이상"></label>
      ${join ? `<label class="acct-check"><input id="acct-adopt" type="checkbox" checked>
        이 기기의 세이브 이어받기</label>` : ""}
    </div>
    <p class="acct-msg" id="acct-msg"></p>
    <div class="btns">
      <button class="btn" data-x="cancel">취소</button>
      <button class="btn primary" data-x="go">${join ? "가입하기" : "로그인"}</button>
    </div>`);
  const msg = $("#acct-msg");
  const say = (t) => { if (msg) msg.textContent = t; };
  const submit = async () => {
    const username = ($("#acct-id").value || "").trim().toLowerCase();
    const password = $("#acct-pw").value || "";
    if (!username || !password) { say("아이디와 비밀번호를 입력하세요."); return; }
    const adoptEl = $("#acct-adopt");
    const body = { username, password, adopt: !!(adoptEl && adoptEl.checked) };
    say("처리 중…");
    try {
      const r = await api(join ? "auth/register" : "auth/login", {
        method: "POST", body: JSON.stringify(body),
      });
      saveToken(r.token);
      ACCOUNT = r.account || {};
      applyProfile(r.profile);
      closeModal();
      toast(`${join ? "가입 완료" : "로그인 완료"} · ${ACCOUNT.username}${r.adopted ? " · 세이브를 이어받았습니다" : ""}`);
      if (current === "settings") renderSettings();
    } catch (e) { say(e.message); }
  };
  $$("#modal-root [data-x]").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.x === "cancel") { closeModal(); openAccountSheet(); return; }
    if (b.dataset.x === "go") submit();
  }));
  const pwEl = $("#acct-pw");
  if (pwEl) pwEl.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
}

async function doLogout() {
  try { await api("auth/logout", { method: "POST", body: "{}" }); } catch (e) { /* 이미 만료 */ }
  saveToken("");
  ACCOUNT = {};
  try { applyProfile(await api("profile")); } catch (e) { /* noop */ }
  closeModal();
  toast("로그아웃 · 이 기기의 게스트 세이브로 돌아왔습니다");
  if (current === "settings") renderSettings();
  else if (current === "more") renderMore();
}

/* ============================================================
   공지사항 · 첫 기동 팝업
   ============================================================ */
const NOTICE_HIDE_KEY = "arcana.noticeHiddenOn";
const NOTICE_READ_KEY = "arcana.noticeRead";
function storeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function storeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 저장 불가 환경 */ } }
function noticeById(id) { return (M.notices || []).find((n) => n.id === id) || null; }
function latestNotice() {
  const list = M.notices || [];
  const pin = list.filter((n) => n.pin);
  return (pin.length ? pin : list)[0] || null;
}
function noticeCatClass(cat) {
  return cat === "확률" ? "prob" : cat === "이벤트" ? "event" : cat === "업데이트" ? "update" : "info";
}
function noticeBodyHtml(n) {
  return (n.body || []).map((l) => `<p>${esc(l)}</p>`).join("");
}
function renderNotices() {
  const list = M.notices || [];
  const sub = $("#notice-sub");
  if (sub) sub.textContent = `총 ${list.length}건 · 업데이트 · 이벤트 · 확률 안내`;
  const wrap = $("#notice-list");
  wrap.innerHTML = list.map((n) => `<div class="notice-item ${n.pin ? "pinned" : ""}" data-notice-item="${n.id}">
    <button class="ni-hd" data-notice-toggle="${n.id}">
      <span class="ni-cat ${noticeCatClass(n.cat)}">${esc(n.cat)}</span>
      <span class="ni-title">${esc(n.title)}</span>
      <span class="ni-date">${esc(n.date)}</span>
      <span class="ni-go">▾</span>
    </button>
    <div class="ni-body" hidden>
      ${noticeBodyHtml(n)}
      ${n.link === "rates" ? '<button class="ni-rate" data-notice-rates="1">확률 정보 열기 ›</button>' : ""}
    </div>
  </div>`).join("") || `<p class="foot-note">등록된 공지사항이 없습니다.</p>`;
  $$("#notice-list [data-notice-toggle]").forEach((b) => b.addEventListener("click", () => {
    const item = b.closest(".notice-item");
    const body = item.querySelector(".ni-body");
    const open = !body.hidden;
    body.hidden = open;
    item.classList.toggle("open", !open);
  }));
  $$("#notice-list [data-notice-rates]").forEach((b) => b.addEventListener("click", () => openRateInfo(0)));
  const latest = latestNotice();
  if (latest) storeSet(NOTICE_READ_KEY, latest.id);
  const dot = $("#dot-more-notice");
  if (dot) dot.classList.remove("on");
  updateNoticeBadge();
}
function updateNoticeBadge() {
  const latest = latestNotice();
  const dot = $("#dot-more-notice");
  if (!dot || !latest) return;
  dot.classList.toggle("on", storeGet(NOTICE_READ_KEY) !== latest.id);
}
function openNoticePopup(n) {
  const notice = n || latestNotice();
  if (!notice) return;
  openModal(`<div class="np" data-notice="${notice.id}">
    <div class="np-hd">
      <span class="ni-cat ${noticeCatClass(notice.cat)}">${esc(notice.cat)}</span>
      <span class="np-date">${esc(notice.date)}</span>
    </div>
    <h3 class="np-title">${esc(notice.title)}</h3>
    <div class="np-body">${noticeBodyHtml(notice)}</div>
    ${notice.link === "rates" ? '<button class="np-rate" data-x="rates">확률 정보 열기 ›</button>' : ""}
    <label class="np-hide"><input type="checkbox" id="np-hide-today"><span>오늘 하루 표시하지 않기</span></label>
    <div class="btns">
      <button class="btn" data-x="notices">공지사항</button>
      <button class="btn primary" data-x="close">닫기</button>
    </div>
  </div>`);
  const close = (goList) => {
    const cb = $("#np-hide-today");
    if (cb && cb.checked) storeSet(NOTICE_HIDE_KEY, M.today || new Date().toISOString().slice(0, 10));
    closeModal();
    if (goList) go("notice");
  };
  $$("#modal-root [data-x]").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    if (b.dataset.x === "rates") { closeModal(); openRateInfo(0); return; }
    close(b.dataset.x === "notices");
  }));
}
function maybeShowNoticePopup() {
  if (viewerOpen() || !modalClosed()) return;
  const n = noticeById(M.popupNotice) || latestNotice();
  if (!n) return;
  const today = M.today || new Date().toISOString().slice(0, 10);
  if (storeGet(NOTICE_HIDE_KEY) === today) return;
  openNoticePopup(n);
}

/* ============================================================
   기타 · 미션 · 랭킹 · 도움말
   ============================================================ */
function renderMore() {
  $("#more-sub").textContent = `RANK ${P.rank} · 보유 ${P.slotsUsed}/${P.slots}`;
  $("#more-account").innerHTML = `
    <b>수호자 기록</b><br>
    계정 ${ACCOUNT.username ? `${esc(ACCOUNT.username)} (로그인)` : "게스트 · 이 기기 세이브"}<br>
    랭크 ${P.rank} · EXP ${fmt(P.exp)}/${fmt(P.expNeed)}<br>
    팀 코스트 ${P.cost}/${P.costMax} · 스태미너 ${P.stamina}/${P.staminaMax}<br>
    마법석 ${fmt(P.gems)} · 골드 ${fmt(P.gold)}`;
  updateBadges();
}

function missionState(id) {
  const s = P.missions[id] || { progress: 0, claimed: false };
  const def = M.missionDefs[id];
  return { raw: s.progress || 0, claimed: !!s.claimed, goal: def ? def.goal : 1 };
}

function renderMissions() {
  const ck = P.checkin || {};
  $("#btn-checkin").disabled = !ck.canClaim;
  $("#btn-checkin").textContent = ck.canClaim ? "출석하기" : "출석 완료";
  $("#checkin-row").innerHTML = (M.checkin || []).map((r, i) => {
    const day = i + 1;
    const done = (ck.day || 0) >= day;
    const today = ck.canClaim && (ck.day || 0) + 1 === day;
    const reward = r.gems ? `💎${r.gems}` : `🪙${fmt(r.gold)}`;
    return `<div class="cday ${done ? "done" : ""} ${today ? "today" : ""}">
      <div class="cd-n">${day}일</div><div class="cd-r">${reward}</div></div>`;
  }).join("");
  const rows = (list, title) => `<div class="mgroup-title">${title}</div>` + list.map((m) => {
    const st = missionState(m.id);
    const pct = Math.min(100, (st.raw / m.goal) * 100);
    const complete = st.raw >= m.goal;
    const rw = m.reward.gems ? `💎 ${m.reward.gems}` : `🪙 ${fmt(m.reward.gold)}`;
    const btn = st.claimed
      ? `<span class="m-rw" style="color:#7f8ba3">수령 완료</span>`
      : complete ? `<button class="claim-btn" data-claim="${m.id}">받기</button>`
        : `<span class="m-rw">${rw}</span>`;
    return `<div class="mission ${complete && !st.claimed ? "done" : ""}">
      <span class="m-ico">${missionIcon(m.icon)}</span>
      <div class="m-body">
        <div class="m-name"><span>${esc(m.name)}</span><em>${fmt(Math.min(st.raw, m.goal))} / ${fmt(m.goal)}</em></div>
        <div class="m-bar"><i style="width:${pct}%"></i></div>
      </div>${btn}</div>`;
  }).join("");
  $("#daily-list").innerHTML = rows(M.missions.daily || [], "일일 미션");
  $("#weekly-list").innerHTML = rows(M.missions.weekly || [], "주간 미션");
  $("#mission-sub").textContent = `오늘 ${P.periods.daily || ""}`;
  $$("#daily-list [data-claim], #weekly-list [data-claim]").forEach((b) =>
    b.addEventListener("click", () => claimMission(b.dataset.claim)));
}

function missionIcon(kind) {
  const map = {
    sword: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#ffcf7a" stroke-width="1.7"><path d="M17 4l3 3-8 8-3-3z"/><path d="M7 13l4 4-4 4-4-4z"/></svg>',
    combo: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#9be7ff" stroke-width="1.7"><path d="M4 15l4-6 4 4 4-7 4 5"/></svg>',
    orb: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#b6f0a8" stroke-width="1.7"><circle cx="12" cy="12" r="7"/><path d="M8 9a5 5 0 0 1 5-2"/></svg>',
    gem: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#a9ddff" stroke-width="1.7"><path d="M12 3l6 5-6 13-6-13z"/></svg>',
    star: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="#ffd76b" stroke-width="1.7"><path d="M12 4l2.6 5.4 6 .8-4.4 4.2 1 5.9-5.2-2.9-5.2 2.9 1-5.9L3.4 10l6-.8z"/></svg>',
  };
  return map[kind] || map.star;
}

async function claimMission(id) {
  try {
    const r = await api("mission/claim", { method: "POST", body: JSON.stringify({ id }) });
    applyProfile(r.profile);
    renderMissions();
    toast("보상을 받았습니다");
  } catch (e) { toast(e.message); }
}
async function doCheckin() {
  try {
    const r = await api("checkin", { method: "POST", body: "{}" });
    applyProfile(r.profile);
    renderMissions();
    const rw = r.reward.gems ? `💎 ${r.reward.gems}` : `🪙 ${fmt(r.reward.gold)}`;
    toast(`${r.day}일차 출석 · ${rw}`);
  } catch (e) { toast(e.message); }
}

let rankDungeon = "fire";
function renderRank() {
  $("#rank-dungeons").innerHTML = M.dungeons.map((d) =>
    `<button class="chip ${rankDungeon === d.id ? "on" : ""}" data-r="${d.id}">${esc(d.name)}</button>`).join("");
  $$("#rank-dungeons [data-r]").forEach((b) => b.addEventListener("click", () => {
    rankDungeon = b.dataset.r; renderRank();
  }));
  $("#rank-list").innerHTML = '<div class="head-sub" style="padding:8px 2px">불러오는 중…</div>';
  api(`ranking?dungeon=${rankDungeon}`).then((r) => {
    if (rankDungeon !== r.dungeon) return;
    $("#rank-list").innerHTML = r.rows.map((row) => `
      <div class="rank-row ${row.me ? "me" : ""}">
        <span class="rank-no">${row.rank}</span>
        <div class="rank-name"><b>${row.me ? "수호자 (나)" : esc(row.name)}</b><span>${row.me ? "나의 기록" : esc(row.guild)}</span></div>
        <div class="rank-score"><b>${fmt(row.score)}</b><span>${row.combo}콤보 · ${row.turns}턴</span></div>
      </div>`).join("");
    $("#rank-sub").textContent = r.myRank ? `내 순위 ${r.myRank}위` : "첫 기록을 세워보세요";
  }).catch(() => { $("#rank-list").innerHTML = '<div class="head-sub" style="padding:8px 2px">기록을 불러오지 못했습니다.</div>'; });
}

function renderHelp() {
  const T = I18N.t;
  const P = (key, ...ins) => {
    const v = {};
    ins.forEach((x, i) => { v[i] = x; });
    return `<p>${T(key, v)}</p>`;
  };
  const affRow = (a) => {
    const row = M.aff[a] || {};
    const parts = [];
    ATTR_ORDER.slice(0, 5).forEach((d) => {
      const v = row[d] || 1;
      const cls = v >= 1.99 ? "aff-2" : v > 1.02 ? "aff-12" : v < 0.98 ? "aff-05" : "";
      parts.push(`<span class="${cls}">${T(ATTR_KO[d])} ${v}x</span>`);
    });
    return `<div class="aff-table"><b>${T(ATTR_KO[a])} →</b><div>${parts.join(" · ")}</div></div>`;
  };
  $("#help-body").innerHTML = `
    <div class="hp-card"><b>${T("한 붓 드래그")}</b>
      ${P("오브를 누른 채 끌면 지나가는 오브와 자리가 바뀝니다. 첫 이동부터 {0} 안에 손을 떼면 확정됩니다.", `<em>${T("5.5초")}</em>${T("(리더스킬로 연장 가능)")}`)}
      ${P("같은 속성 3개 이상을 가로·세로로 맞추면 그 속성 캐릭터가 공격합니다. 맞추지 못하면 드롭은 원래 자리로 돌아갑니다.")}</div>
    <div class="hp-card"><b>${T("연쇄 콤보")}</b>
      ${P("드롭이 지워진 빈 자리로 위 드롭이 내려오고 새 드롭이 떨어집니다. 그 아래에서 또 3개가 맞으면 {0}로 이어지고, 더 맞출 것이 없을 때까지 계속 판정합니다.", `<em>2 COMBO · 3 COMBO</em>`)}
      ${P("콤보가 오를수록 공격력이 {0} 늘어납니다. (1콤보 ×1.00 · 3콤보 ×1.50 · 5콤보 ×2.00) 지금 콤보와 배수는 보드 위에 표시됩니다.", `<em>${T("1콤보당 +25%")}</em>`)}</div>
    <div class="hp-card"><b>${T("전체공격")}</b>
      ${P("한 번에 같은 속성 드롭을 {0} 이어서 지우면 그 속성 공격이 {1}에게 들어갑니다. 화면에 ALL ATTACK 표시가 뜨고, 각 적 위에 피해가 따로 표시됩니다.", `<em>${T("5개 이상")}</em>`, `<em>${T("살아 있는 모든 적")}</em>`)}</div>
    <div class="hp-card"><b>${T("적 선택")}</b>
      ${P("일반 웨이브에는 적이 2~3체 나옵니다. 적 카드를 탭하면 {0}이 붙은 적에게 단일 공격이 몰립니다. 쓰러지면 남은 적으로 타겟이 자동 이동합니다.", `<em>${T("🎯 표식")}</em>`)}
      ${P("브레스·위압 같은 단일 대상 액티브 스킬도 지금 선택한 적에게 들어갑니다. 적이 모두 쓰러지면 다음 웨이브가 바로 시작됩니다.")}</div>
    <div class="hp-card"><b>${T("속성 상성 (사용자 지정 공식)")}</b>
      ${affRow("fire")}${affRow("water")}${affRow("wood")}${affRow("light")}${affRow("dark")}
      ${P("불·물·나무는 삼각 상성 {0} / {1}, 빛·어둠은 서로 {2}에 불·물·나무에 {3}입니다. 데미지 팝업에 {4}로 표시됩니다.", `<span class="aff-2">${T("2배")}</span>`, `<span class="aff-05">${T("0.5배")}</span>`, `<span class="aff-2">${T("2배")}</span>`, `<span class="aff-12">${T("1.2배")}</span>`, `<em>WEAK 2x · 1.2x · RESIST 0.5x</em>`)}</div>
    <div class="hp-card"><b>${T("리더스킬")}</b>
      ${P("파티 {0} 캐릭터의 리더스킬만 전투에 적용됩니다. HP·공격력 배수는 물론, \"4콤보 이상\", \"3속성 이상 동시 공격\" 같은 조건부 배수와 드롭 조작시간 연장까지 실제 계산에 반영됩니다.", `<em>${T("1번 슬롯(맨 앞)")}</em>`)}</div>
    <div class="hp-card"><b>${T("액티브 스킬 충전")}</b>
      ${P("턴이 지나도 자동으로 차지 않습니다. {0}만큼 같은 속성 캐릭터의 게이지가 찹니다. 예: 불 드롭 6개 해소 → 불 속성 캐릭터 게이지 +6.", `<em>${T("퍼즐에서 해소한 드롭 수")}</em>`)}
      ${P("하트 드롭은 {0} 캐릭터와 {1} 캐릭터 게이지를 충전합니다.", `<em>${T("빛 속성")}</em>`, `<em>${T("서포트 역할")}</em>`)}
      ${P("게이지가 가득 차면 초상화를 탭해 발동하세요. 더블 변환 · 인핸스 · 피해 경감 방패 · 위압 · 브레스 · 대량 회복이 있습니다.")}</div>
    <div class="hp-card"><b>${T("스태미너 · 랭크")}</b>
      ${P("스테이지 입장에 스태미너를 씁니다. {0} 자연 회복되고, 클리어 EXP로 랭크업하면 최대 스태미너·팀 코스트가 오르고 스태미너가 전부 회복됩니다.", `<em>${T("3분마다 1")}</em>`)}
      ${P("마법석 1개로 스태미너 전체 회복, 1개로 몬스터 박스 +5칸 확장이 가능합니다.")}</div>
    <div class="hp-card"><b>${T("한계돌파 (+1~+4)")}</b>
      ${P("같은 캐릭터를 다시 얻으면 {0}이 되고, 단계마다 HP·공격력·회복력이 {1}씩 오릅니다(최대 +4).", `<em>${T("한계돌파 +1")}</em>`, `<em>10%</em>`)}
      ${P("+4까지 채운 뒤 또 중복을 얻으면 {0}됩니다. (R 골드 400 · SR 골드 1,500 · SSR 마법석 2 + 골드 2,000 · UR 마법석 5 + 골드 5,000)", `<em>${T("마법석·골드로 환급")}</em>`)}
      ${P("단계별 연출: +1 속성 오라 → +2 회전 마법진 → +3 상승 빛 입자 → +4 황금 테두리 광채.")}</div>
    <div class="hp-card"><b>${T("던전 진행 · 챌린지")}</b>
      ${P("노멀 던전 15개 × 5스테이지가 순서대로 이어집니다. 이전 던전의 마지막 층을 클리어해야 다음 던전이 열립니다.")}
      ${P("모든 노멀 던전을 마치면 {0}(강림·극한·초지옥·무한)이 열립니다. 적 {1}, 보스 {2}, 공격할 때마다 {3}, 매 턴 {4} 패턴이 있습니다.", `<em>${T("챌린지 4종")}</em>`, `<em>${T("DEF 3~4배")}</em>`, `<em>${T("선제공격")}</em>`, `<em>${T("광폭화")}</em>`, `<em>${T("자가 회복")}</em>`)}
      ${P("챌린지는 첫 클리어 마법석과 최상위 소재·보스 캐릭터 드랍이 훨씬 많습니다.")}</div>
    <div class="hp-card"><b>${T("계정")}</b>
      ${P("기타 → 시스템 설정에서 {0}을 하면 계정별로 세이브가 분리됩니다. 각자 아이디로 플레이하고 이어서 진행할 수 있습니다.", `<em>${T("회원가입·로그인")}</em>`)}
      ${P("로그인하지 않으면 이 기기의 세이브로 그대로 이어집니다. 가입할 때 {0}를 고르면 지금 기록이 계정으로 옮겨집니다.", `<em>${T("「이 기기 세이브 이어받기」")}</em>`)}</div>
    <div class="hp-card"><b>${T("강화 · 진화")}</b>
      ${P("파워업: 소재·캐릭터를 최대 5개 먹여 EXP를 얻습니다. 같은 속성 재료는 1.5배. 골드는 얻는 EXP의 절반.")}
      ${P("진화: 룬·정령석·시드·플라워 같은 소재와 리틀 드래곤 캐릭터를 모아 상위 등급으로 진화합니다.")}</div>`;
}

/* ============================================================
   이벤트 / 부트
   ============================================================ */
$("#btn-stam-plus").addEventListener("click", () => {
  const full = P.stamina >= P.staminaMax;
  openModal(`<h3>스태미너</h3><div class="sub">${P.stamina} / ${P.staminaMax} · ${full ? "가득 참" : "다음 회복 " + mmss(P.nextRegenIn)}</div>
    <div class="rows">
      <div class="row"><span>마법석 전체 회복</span><b>💎 1</b></div>
      <div class="row"><span>보유 마법석</span><b>${fmt(P.gems)}</b></div>
      <div class="row"><span>자연 회복</span><b>3분당 1</b></div>
    </div>
    <div class="btns"><button class="btn" data-x="no">닫기</button>
      <button class="btn primary" data-x="yes" ${full ? "disabled" : ""}>전체 회복</button></div>`);
  $$("#modal-root [data-x]").forEach((b) => b.addEventListener("click", async () => {
    closeModal();
    if (b.dataset.x !== "yes") return;
    try {
      const r = await api("stamina/refill", { method: "POST", body: "{}" });
      applyProfile(r.profile);
      toast(`스태미너 +${r.gained} 회복`);
    } catch (e) { toast(e.message); }
  }));
});
$("#cur-stam").addEventListener("click", () => $("#btn-stam-plus").click());
$("#btn-help").addEventListener("click", () => go("help"));
$("#leader-chip").addEventListener("click", () => {
  if (!B.leader) return;
  openModal(`<h3>${esc(B.leader.name)}</h3><div class="sub">리더스킬 (파티 1번 슬롯)</div>
    <div class="rows"><div class="row"><span>효과</span><b>${esc(B.leader.desc)}</b></div></div>
    <div class="btns"><button class="btn primary" data-x="ok">확인</button></div>`);
  $("#modal-root [data-x=ok]").addEventListener("click", closeModal);
});
$("#btn-flee").addEventListener("click", () => {
  if (!B.active || B.over) { stack = ["dungeon", "stages"]; showScreen("stages"); return; }
  pendingNav = "back"; askFlee();
});
$$(".tab").forEach((t) => t.addEventListener("click", () => tabTo(t.dataset.tab)));
$$("[data-go]").forEach((b) => b.addEventListener("click", () => go(b.dataset.go)));
$$("[data-back]").forEach((b) => b.addEventListener("click", back));
$("#btn-slot-expand").addEventListener("click", () => askExpandSlots("몬스터 박스 슬롯을 확장합니다."));
$("#btn-box-expand").addEventListener("click", () => askExpandSlots("몬스터 박스 슬롯을 확장합니다."));
$("#btn-pull1").addEventListener("click", () => doPull(1, false));
$("#btn-pull10").addEventListener("click", () => doPull(10, false));
$("#btn-pull-free").addEventListener("click", () => doPull(1, true));
const btnRates = $("#btn-rates");
if (btnRates) btnRates.addEventListener("click", () => openRateInfo(0));
$("#btn-checkin").addEventListener("click", doCheckin);
$("#btn-power-go").addEventListener("click", doPowerup);

boardEl.addEventListener("pointerdown", onDown);
boardEl.addEventListener("pointermove", onMove);
boardEl.addEventListener("pointerup", (e) => onUp(e, false));
boardEl.addEventListener("pointercancel", (e) => onUp(e, true));
boardEl.addEventListener("pointerleave", (e) => { if (B.drag && e.pointerType === "mouse") onUp(e); });
boardEl.addEventListener("contextmenu", (e) => e.preventDefault());

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && ready) {
    api("profile").then((p) => { applyProfile(p); }).catch(() => {});
  }
});

/* ============================================================
   오프닝 타이틀 화면
   ============================================================ */
const TITLE_EL = document.querySelector("#title-screen");
let titleOpen = !!TITLE_EL;
let titleBound = false;

function buildTitleLangs() {
  const box = $("#ts-langs");
  if (!box || box.dataset.built) return;
  box.dataset.built = "1";
  box.innerHTML = I18N.codes.map((c) =>
    `<button class="ts-lang" data-lang="${c}" data-i18n-skip="1" aria-pressed="${c === I18N.lang}">${I18N.label[c]}</button>`).join("");
  $$("#ts-langs [data-lang]").forEach((b) => b.addEventListener("click", () => I18N.setLang(b.dataset.lang)));
}
function syncTitleLangs() {
  $$("#ts-langs [data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === I18N.lang)));
}
function syncTitleAccount() {
  const b = $("#ts-login");
  if (!b) return;
  b.textContent = ACCOUNT.username ? `계정 · ${ACCOUNT.username}` : I18N.t("계정 로그인");
}
function titleReady() {
  const load = $("#ts-loading");
  if (load) load.hidden = true;
  const start = $("#ts-start");
  if (start) start.hidden = false;
  const row = $("#ts-row");
  if (row) row.hidden = false;
  syncTitleAccount();
}
function titleFail(e) {
  const load = $("#ts-loading");
  const txt = $("#ts-loading-txt");
  if (load) load.classList.add("err");
  if (txt) txt.textContent = `${I18N.t("성역에 연결하지 못했습니다")} · ${e && e.message ? e.message : ""}`;
  const start = $("#ts-start");
  if (start) start.hidden = true;
  const row = $("#ts-row");
  if (row) row.hidden = false;
  const retry = $("#ts-retry");
  if (retry) retry.hidden = false;
}
function showTitleScreen() {
  if (!TITLE_EL) return;
  titleOpen = true;
  TITLE_EL.hidden = false;
  void TITLE_EL.offsetWidth;
  TITLE_EL.classList.remove("hide");
  buildTitleLangs();
  syncTitleLangs();
  syncTitleAccount();
  const start = $("#ts-start");
  if (start) start.hidden = !ready;
  const row = $("#ts-row");
  if (row) row.hidden = false;
  const load = $("#ts-loading");
  if (load && ready) load.hidden = true;
}
function startFromTitle() {
  if (!titleOpen || !ready) return;
  titleOpen = false;
  if (TITLE_EL) {
    TITLE_EL.classList.add("hide");
    setTimeout(() => {
      if (!titleOpen) {
        TITLE_EL.hidden = true;
        TITLE_EL.classList.remove("hide");
      }
    }, 620);
  }
  setTimeout(() => maybeShowNoticePopup(), 520);
}
function bindTitle() {
  if (titleBound || !TITLE_EL) return;
  titleBound = true;
  buildTitleLangs();
  syncTitleAccount();
  const start = $("#ts-start");
  if (start) start.addEventListener("click", startFromTitle);
  const login = $("#ts-login");
  if (login) login.addEventListener("click", openAccountSheet);
  const retry = $("#ts-retry");
  if (retry) retry.addEventListener("click", () => location.reload());
  const art = $("#ts-art");
  if (art) art.addEventListener("click", () => { if (ready) startFromTitle(); });
  I18N.onChange(() => {
    syncTitleLangs();
    syncTitleAccount();
    if (ready) rerender();
  });
}

async function boot() {
  buildDefs();
  preloadOrbs();
  loadSettings();
  paintIcons();
  bindTitle();
  try {
    let master = window.initialData;
    if (!master || !master.dungeons) master = await api("load");
    applyMaster(master);
    if (!(master.units || []).length) {
      const uidx = await api("units");
      hydrateUnits(uidx);
    }
    try {
      const me = await api("auth/me");
      ACCOUNT = me.account || {};
      if (!me.account && getToken()) saveToken("");
    } catch (e) { ACCOUNT = {}; }
    const prof = await api("profile");
    applyProfile(prof);
    ready = true;
    showScreen("dungeon");
  } catch (e) {
    titleFail(e);
    return;
  }
  titleReady();
}

/* 개발/검증용 훅 (화면에는 영향 없음) */
window.__ARCANA__ = {
  B, P, M,
  get cells() { return cells; },
  get screen() { return current; },
  get stack() { return stack.slice(); },
  chargeAll() { B.units.forEach((u) => { u.gauge = u.cd; }); updateBattleHud(); },
  get moveMs() { return B.moveMs; },
  get enemies() { return B.enemies.map((e) => ({ name: e.name, hp: e.hp, maxHp: e.maxHp, alive: e.alive, turnLeft: e.turnLeft })); },
  get target() { return B.target; },
  get combo() { return B.combo; },
  setTarget,
  hasMove: () => !!findMove(boardAttrs()),
  counts: () => ({ busy: B.busy, resolving: B.resolving, active: B.active, over: B.over, wi: B.wi }),
  get viewer() { return viewerOpen() ? { id: VIEW.id, side: VIEW.side, scale: VIEW.scale } : null; },
  get dex() { return { cat: dexCat, attr: dexAttr, count: (M.unitList || []).length }; },
  get account() { return { ...ACCOUNT, token: !!getToken() }; },
  get units() { return M.unitList.map((u) => ({ id: u.id, name: u.name, rarity: u.rarity, tint: u.tint, evo: u.evo || null })); },
  get rates() { return RATE_DATA; },
  get settings() { return { ...SETTINGS }; },
  get gachaBanner() { return curBanner(); },
  openRateInfo, openArtViewer, closeArtViewer, openUnitDetail, openNoticePopup, renderDex, noticeHideKey: NOTICE_HIDE_KEY,
  go,
  findMatches, resolveBoard, affinity, useSkill, leaderAtk, chargeTurn, planDamage, condMult,
  evalLeader, emptyTurnStats, showLeaderBurst, flatStrike,
  preemptiveStrike, nextStageInfo, paintLoot,
  toast, openUnitDetail, confirmEvo, renderEvo, closeModal, openModal, showPull, hydrateUnits,
  setBoard(list) {
    list.forEach((a, i) => { if (cells[i]) { cells[i].a = a; cells[i].el.dataset.a = a; } });
  },
  gauges() { return B.units.map((u) => ({ id: u.id, attr: u.attr, role: u.role, g: u.gauge, cd: u.cd })); },
};

boot();
})();
