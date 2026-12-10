/* ============================================================
   아르카나 사가 : 성역의 수호자 — 다국어(i18n) 엔진
   지원: ko(원문) · en · ja · zh
   · 사전 형식  { "한국어 원문": ["English", "日本語", "中文"] }
     ( window.TXT_CORE / window.TXT_UI / window.TXT_DATA 에 나눠 담는다 )
   · 화면 텍스트: DOM 자동 번역 — 원문을 보관해 두고 언어가 바뀌면 다시 적용
   · 코드 안 문자열: I18N.t("원문") · I18N.t("보유 {n}", {n: 3})
   ============================================================ */
(function () {
  'use strict';

  var CODES = ['ko', 'en', 'ja', 'zh'];
  var LABEL = { ko: '한국어', en: 'English', ja: '日本語', zh: '简体中文' };
  var SHORT = { ko: '한국어', en: 'EN', ja: '日本語', zh: '中文' };
  var KEY = 'arcana.lang.v1';
  var LANG = 'ko';
  var DICT = null;
  var listeners = [];
  var mo = null;
  var pending = false;
  var queue = [];
  var attrQueue = [];

  /* ---------------- 사전 ----------------
     i18n.js 가 먼저 실행되고 사전 파일이 뒤따라 오므로, 새로 들어온 사전 객체를
     발견할 때마다 합쳐 넣는다(캐시를 비워 두면 첫 호출 때 빈 사전이 굳는다). */
  var SEEN = {};
  function dict() {
    if (!DICT) DICT = {};
    ['TXT_DATA', 'TXT_UI', 'TXT_CORE'].forEach(function (name) {
      var o = window[name];
      if (!o || SEEN[name] === o) return;
      SEEN[name] = o;
      for (var k in o) { if (Object.prototype.hasOwnProperty.call(o, k)) DICT[k] = o[k]; }
    });
    return DICT;
  }
  function langIndex() { var i = CODES.indexOf(LANG); return i < 0 ? 0 : i; }

  /* 조합 문장(숫자·이름이 끼는 문장) 규칙 — $1..$9 는 캡처 그룹 */
  var RULES = [
    [/^보유 (\d+) \/ (\d+)$/, ['Owned $1 / $2', '所持 $1 / $2', '拥有 $1 / $2']],
    [/^보유 (\d+)종$/, ['$1 owned', '$1体所持', '拥有 $1 个']],
    [/^코스트 (\d+) \/ (\d+)$/, ['Cost $1 / $2', 'コスト $1 / $2', '费用 $1 / $2']],
    [/^코스트 (\d+)$/, ['Cost $1', 'コスト $1', '费用 $1']],
    [/^총 (\d+)건 · (.+)$/, ['~1 total · ~2', '計 ~1件・~2', '共 ~1 条 · ~2']],
    [/^총 (\d+)건$/, ['$1 total', '計 $1件', '共 $1 条']],
    [/^도감 (\d+)종$/, ['$1 in codex', '図鑑 $1種', '图鉴 $1 种']],
    [/^수집 (\d+) \/ (\d+)$/, ['Collected $1 / $2', '収集 $1 / $2', '收集 $1 / $2']],
    [/^보유 (\d+)$/, ['Held $1', '所持 $1', '持有 $1']],
    [/^계정 · (.+)$/, ['Account · $1', 'アカウント・$1', '账号 · $1']],
    [/^(.+) 계정으로 플레이 중$/, ['Playing on the $1 account', '$1 アカウントでプレイ中', '正在使用 $1 账号游戏']],
    [/^(.+) · 계정$/, ['$1 · Account', '$1・アカウント', '$1 · 账号']],
    [/^(.+) 켜짐$/, ['$1 on', '$1 オン', '$1 开启']],
    [/^(.+) 꺼짐$/, ['$1 off', '$1 オフ', '$1 关闭']],
    [/^(.+) 완료$/, ['$1 complete', '$1 完了', '$1 完成']],
    [/^(.+) 실패$/, ['$1 failed', '$1 失敗', '$1 失败']],
    [/^(\d+)일 출석$/, ['Day $1 check-in', '$1日目出席', '第 $1 天签到']],
    [/^(\d+)일$/, ['Day $1', '$1日', '$1 天']],
    [/^\+(\d+)칸$/, ['+$1 slots', '+$1枠', '+$1 格']],
    [/^Lv\.? ?(\d+)$/, ['Lv.$1', 'Lv.$1', 'Lv.$1']],
    [/^(\d+)콤보$/, ['$1 combo', '$1コンボ', '$1 连击']],
    [/^(\d+)연쇄$/, ['$1 chain', '$1連鎖', '$1 连锁']],
    [/^(\d+)턴$/, ['$1 turn(s)', '$1ターン', '$1 回合']],
    [/^(\d+)체$/, ['$1 targets', '$1体', '$1 目标']],
    [/^(\d+)%$/, ['$1%', '$1%', '$1%']]
  ];

  function outOf(entry, i) {
    if (entry == null) return null;
    if (typeof entry === 'string') return i === 0 ? entry : entry;
    if (Array.isArray(entry)) {
      var v = entry[i - 1];
      return (v == null || v === '') ? null : v;
    }
    if (typeof entry === 'object') {
      var c = CODES[i];
      return entry[c] == null ? null : entry[c];
    }
    return null;
  }

  /* 규칙 결과에서  $1 = 원문 그대로,  ~1 = 그 조각도 번역 */
  function fill(tpl, m) {
    return tpl.replace(/[~$](\d)/g, function (all, n) {
      var raw = m[+n] == null ? '' : m[+n];
      if (all.charAt(0) === '~') {
        var tr = one(raw);
        if (tr == null) tr = phrase(raw);
        if (tr != null) return tr;
      }
      return raw;
    });
  }

  /* 한 덩어리(원문) → 번역. 못 찾으면 null */
  function one(core) {
    var i = langIndex();
    if (i === 0) return core;
    var d = dict();
    if (Object.prototype.hasOwnProperty.call(d, core)) {
      var hit = outOf(d[core], i);
      if (hit != null) return hit;
    }
    var all = RULES.concat(window.I18N_EXTRA_RULES || []);
    for (var r = 0; r < all.length; r++) {
      var m = core.match(all[r][0]);
      if (m) {
        var tpl = outOf(all[r][1], i);
        if (tpl == null) continue;
        return fill(tpl, m);
      }
    }
    /* "○○의 △△" → '△△ of ○○' (칭호·리더스킬 이름) */
    var mm = core.match(/^(.+?)의 (.+)$/);
    if (mm) {
      var a = one(mm[1]);
      var b = one(mm[2]);
      if (a != null && b != null) {
        if (i === 1) return b + ' of ' + a;
        if (i === 2) return a + 'の' + b;
        return a + '之' + b;
      }
    }
    return null;
  }

  function hasHangul(s) { return /[\uac00-\ud7a3]/.test(s); }

  /* 문장 → 번역. ① 통째 ② " · " 로 나눠 조각별 ③ 실패 시 null */
  function splitJoin(core, sep) {
    if (core.indexOf(sep) < 0) return null;
    var parts = core.split(sep);
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].replace(/^\s+|\s+$/g, '');
      if (!p) { out.push(p); continue; }
      if (!hasHangul(p)) { out.push(p); continue; }
      var tr = one(p);
      if (tr == null) tr = phrase(p);
      if (tr == null) return null;
      out.push(tr);
    }
    return out.join(sep);
  }
  function phrase(core) {
    var i = langIndex();
    if (i === 0) return core;
    if (!hasHangul(core)) return core;
    var w = one(core);
    if (w != null) return w;
    var j = splitJoin(core, ' · ');
    if (j != null) return j;
    j = splitJoin(core, ' + ');
    if (j != null) return j;
    return null;
  }

  /* ---------------- 공개 API ---------------- */
  function t(key, vars) {
    if (key == null) return '';
    var s = String(key);
    var out = phrase(s);
    if (out == null) out = s;
    if (vars) {
      out = out.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
    }
    return out;
  }
  /* 서버 마스터 데이터(이름·설명)용 — 사전에 없으면 원문 유지 */
  function tData(key) { return t(key); }

  function detect() {
    var list = [];
    try {
      if (navigator.languages && navigator.languages.length) list = Array.prototype.slice.call(navigator.languages);
      if (navigator.language) list.push(navigator.language);
    } catch (e) { /* noop */ }
    for (var k = 0; k < list.length; k++) {
      var s = String(list[k] || '').toLowerCase();
      if (s.indexOf('ko') === 0) return 'ko';
      if (s.indexOf('ja') === 0) return 'ja';
      if (s.indexOf('zh') === 0) return 'zh';
      if (s.indexOf('en') === 0) return 'en';
    }
    return 'en';
  }

  function valid(code) { return CODES.indexOf(code) >= 0; }

  function stored() {
    try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; }
  }

  function setLang(code, silent) {
    if (!valid(code)) return false;
    LANG = code;
    try { localStorage.setItem(KEY, code); } catch (e) { /* noop */ }
    try { document.documentElement.lang = code; } catch (e) { /* noop */ }
    try { document.title = t('아르카나 사가 : 성역의 수호자'); } catch (e) { /* noop */ }
    apply(document.body);
    if (!silent) {
      listeners.forEach(function (fn) { try { fn(code); } catch (e) { /* noop */ } });
    }
    return true;
  }

  function onChange(fn) { if (typeof fn === 'function') listeners.push(fn); }

  /* ---------------- DOM 자동 번역 ---------------- */
  var NODE_STATE = new WeakMap();   // textNode -> { ko, out }
  var ATTR_STATE = new WeakMap();   // element -> { attr: { ko, out } }
  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  var SKIP = 'script,style,textarea,noscript,[data-i18n-skip],.ts-lang';

  function skipNode(el) {
    if (!el) return false;
    if (el.closest && el.closest(SKIP)) return true;
    return false;
  }

  function localizeText(node) {
    var raw = node.nodeValue;
    if (!raw) return;
    var st = NODE_STATE.get(node);
    if (!st || (st.out != null && st.out !== raw) || (st.out == null && st.ko !== raw)) {
      st = { ko: raw, out: null };
      NODE_STATE.set(node, st);
    }
    var src = st.out != null ? st.ko : raw;   // 이미 번역된 노드는 원문에서 다시 번역
    var m = src.match(/^(\s*)([\s\S]*?)(\s*)$/);
    var core = m[2];
    if (!core) return;
    var tr = phrase(core);
    var next;
    if (tr == null) next = src;             // 사전에 없음 → 원문 유지
    else next = m[1] + tr + m[3];
    st.out = next;
    if (node.nodeValue !== next) node.nodeValue = next;
  }

  function localizeAttrs(el) {
    for (var a = 0; a < ATTRS.length; a++) {
      var name = ATTRS[a];
      if (!el.hasAttribute || !el.hasAttribute(name)) continue;
      var raw = el.getAttribute(name);
      if (!raw) continue;
      var bag = ATTR_STATE.get(el);
      if (!bag) { bag = {}; ATTR_STATE.set(el, bag); }
      var st = bag[name];
      if (!st || (st.out != null && st.out !== raw) || (st.out == null && st.ko !== raw)) {
        st = { ko: raw, out: null };
        bag[name] = st;
      }
      var src = st.out != null ? st.ko : raw;
      var tr = phrase(src.trim());
      var next = tr == null ? src : tr;
      st.out = next;
      if (el.getAttribute(name) !== next) el.setAttribute(name, next);
    }
  }

  /* 인라인 태그(<em> 등)가 섞인 문단은 텍스트 노드가 조각나므로,
     문단 전체 텍스트를 키로 사전을 찾아 innerHTML 을 통째로 바꾼다. */
  var BLOCK_ORIG = new WeakMap();
  var BLOCK_TAGS = { P: 1, B: 1, STRONG: 1, EM: 1, SPAN: 1, DIV: 1, LI: 1, SMALL: 1, H3: 1, H4: 1, DT: 1, DD: 1, TH: 1, TD: 1 };
  var INLINE_OK = { EM: 1, B: 1, STRONG: 1, SPAN: 1, I: 1, SMALL: 1, BR: 1 };
  function localizeBlock(el) {
    if (!el || !el.tagName || !BLOCK_TAGS[el.tagName]) return;
    if (!el.firstElementChild) return;
    var kids = el.children;
    for (var i = 0; i < kids.length; i++) {
      if (!INLINE_OK[kids[i].tagName]) return;
    }
    var rec = BLOCK_ORIG.get(el);
    if (rec && rec.out != null && el.innerHTML !== rec.out) rec = null;   // 다시 그려진 요소
    if (!rec) {
      rec = { ko: el.innerHTML, out: null };
      BLOCK_ORIG.set(el, rec);
    }
    var holder = document.createElement('div');
    holder.innerHTML = rec.ko;
    var key = (holder.textContent || '').replace(/\s+/g, ' ').trim();
    if (!key || key.length > 320 || !hasHangul(key)) return;
    if (LANG === 'ko') {
      if (rec.out != null) { el.innerHTML = rec.ko; rec.out = null; }
      return;
    }
    var d = dict();
    if (!Object.prototype.hasOwnProperty.call(d, key)) return;
    var hit = outOf(d[key], langIndex());
    if (hit == null) return;
    if (rec.out === hit) return;
    el.innerHTML = hit;
    rec.out = hit;
  }

  function apply(root) {
    if (!root) return;
    if (LANG === 'ko' && !root.__tsForce) { /* 원문 복원은 아래에서 동일 경로로 처리 */ }
    guard(function () {
      if (root.nodeType === 3) { localizeText(root); return; }
      if (root.nodeType !== 1 && root.nodeType !== 9) return;
      if (root.nodeType === 1 && skipNode(root)) return;
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
        acceptNode: function (n) {
          if (n.nodeType === 1) return skipNode(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      var n = root.nodeType === 1 || root.nodeType === 9 ? walker.nextNode() : null;
      while (n) {
        if (n.nodeType === 3) localizeText(n);
        else localizeAttrs(n);
        n = walker.nextNode();
      }
      if (root.nodeType === 1) localizeAttrs(root);
      if (root.querySelectorAll) {
        var blocks = root.querySelectorAll('p,b,strong,em,span,div,li,small,h3,h4,dt,dd,th,td');
        for (var bi = 0; bi < blocks.length; bi++) localizeBlock(blocks[bi]);
      }
      localizeBlock(root);
    });
  }

  /* 우리가 DOM 을 고치는 동안 감시자를 잠시 떼어 되먹임을 막는다 */
  function guard(fn) {
    var was = !!mo;
    if (was) mo.disconnect();
    try { fn(); } finally { if (was) observe(); }
  }

  function observe() {
    if (!mo || !document.body) return;
    mo.observe(document.body, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title', 'alt']
    });
  }

  function startObserver() {
    if (mo || typeof MutationObserver === 'undefined' || !document.body) return;
    mo = new MutationObserver(function (records) {
      if (LANG === 'ko') return;
      var attrs = [];
      for (var r = 0; r < records.length; r++) {
        var rec = records[r];
        if (rec.type === 'characterData') queue.push(rec.target);
        else if (rec.type === 'attributes') attrs.push(rec.target);
        else if (rec.addedNodes) {
          for (var k = 0; k < rec.addedNodes.length; k++) queue.push(rec.addedNodes[k]);
        }
      }
      if (attrs.length) attrQueue = attrQueue.concat(attrs);
      if (pending || (!queue.length && !attrQueue.length)) return;
      pending = true;
      requestAnimationFrame(function () {
        pending = false;
        var list = queue, al = attrQueue;
        queue = []; attrQueue = [];
        guard(function () {
          for (var i = 0; i < al.length; i++) {
            var el = al[i];
            if (el && el.isConnected && el.nodeType === 1 && !skipNode(el)) localizeAttrs(el);
          }
          for (var j = 0; j < list.length; j++) {
            var n = list[j];
            if (!n || !n.isConnected) continue;
            if (n.nodeType === 3) {
              if (!skipNode(n.parentElement)) localizeText(n);
            } else if (n.nodeType === 1 && !skipNode(n)) {
              apply(n);
            }
          }
        });
      });
    });
    observe();
  }

  function bootDom() {
    try { document.title = t('아르카나 사가 : 성역의 수호자'); } catch (e) { /* noop */ }
    startObserver();
    apply(document.body);
  }
  function init() {
    var s = stored();
    LANG = valid(s) ? s : detect();
    try { document.documentElement.lang = LANG; } catch (e) { /* noop */ }
    /* defer 스크립트는 DOMContentLoaded 직전(= readyState interactive)에 실행되므로
       사전 파일이 모두 올라온 뒤인 DOMContentLoaded/ load 에서 한 번 더 적용한다. */
    if (document.readyState === 'complete') setTimeout(bootDom, 0);
    else {
      document.addEventListener('DOMContentLoaded', bootDom);
      window.addEventListener('load', bootDom);
    }
  }

  window.I18N = {
    codes: CODES, label: LABEL, short: SHORT,
    get lang() { return LANG; },
    t: t, tData: tData, setLang: setLang, onChange: onChange,
    apply: apply, detect: detect, key: KEY,
    has: function (k) { return Object.prototype.hasOwnProperty.call(dict(), k); }
  };

  init();
})();
