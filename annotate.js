/* ============================================================================
 * 页面批注器 · 单文件前端（零依赖）
 *
 * 用法：在页面 </body> 前加一行
 *     <script src="js/annotate.js"></script>
 *
 * 快捷键：Alt+A 批注 ｜ Alt+E 改字 ｜ Alt+L 列表 ｜ Esc 退出
 *
 * 两种模式
 *   批注  点页面任意元素 → 写一句意见 → 存到 .annotations/annotations.json
 *   改字  点文字 → 直接改 → 失焦即存 → 存到 .annotations/overrides.json，
 *         刷新后自动套用（也可由人把改动落回源码，再清掉覆盖记录）
 *
 * 没有连上 annotate-server.py 时（比如直接双击 html 打开），
 * 自动回落到 localStorage，右上角圆点变灰，仍可标注、可导出 JSON。
 * ==========================================================================*/
(function () {
  'use strict';

  if (window.Annotator) return;

  var script = document.currentScript;
  var entryURL = script && script.getAttribute('data-annotate-entry');
  var themes = {
    printing: { label: '#9aa0a8', css: [
      'display:flex;align-items:center;gap:2px;background:#fff;border:1px solid #e3e5e9;',
      'border-radius:8px;padding:4px;box-shadow:0 4px 16px rgba(16,24,40,.12)}',
      '#anoDock button{font:500 12px/1 inherit;color:#3c4149;background:none;border:0;border-radius:5px;',
      '#anoDock button:hover{background:#f4f5f7}',
      '#anoDock button.on{background:#1f2328;color:#fff}',
      '#anoDock .sep{width:1px;height:16px;background:#eceef1;margin:0 3px}',
      '#anoDock .dot{width:6px;height:6px;border-radius:50%;background:#c9cdd4;flex:none}',
      'padding:1px 3px;border-radius:7px;background:#eceef1;color:#5b6169}',
      '#anoMini button{width:44px;height:44px;border-radius:50%;border:1px solid #e3e5e9;background:#fff;',
      'color:#3c4149;cursor:pointer;box-shadow:0 4px 16px rgba(16,24,40,.16);display:flex;align-items:center;',
      '#anoMini button:hover{background:#f4f5f7}',
      'background:#1f2328;color:#fff;font:500 10px/16px -apple-system,sans-serif;padding:0 4px}',
      'background:#1f2328;color:#fff;font-size:11.5px;padding:6px 12px;border-radius:5px;display:none}',
      'background:#fff;border:1px solid #e3e5e9;border-radius:8px;padding:7px 8px 7px 12px;',
      'box-shadow:0 6px 20px rgba(16,24,40,.16);font:12px/1 -apple-system,"PingFang SC",sans-serif;color:#3c4149}',
      '#anoRev button{font:500 12px/1 inherit;color:#fff;background:#1f2328;border:0;border-radius:5px;',
      'outline:1.5px solid #2563eb;outline-offset:2px;border-radius:3px;background:rgba(37,99,235,.05)}',
      '.ano-pin{position:absolute;min-width:16px;height:16px;border-radius:4px;background:#1f2328;color:#fff;',
      '.ano-pin.done{background:#a8adb5}',
      '.ano-pop{position:fixed;z-index:2147483002;width:322px;background:#fff;border:1px solid #e3e5e9;',
      'border-radius:8px;box-shadow:0 10px 34px rgba(16,24,40,.18);padding:12px}',
      '.ano-pop .t{font-size:11.5px;color:#8a9099;margin-bottom:7px;word-break:break-all;line-height:1.5}',
      '.ano-pop .chip{font-size:11px;padding:3px 9px;border-radius:11px;border:1px solid #e3e5e9;',
      'background:#fff;color:#4a5057;cursor:pointer}',
      '.ano-pop .chip.on{background:#1f2328;border-color:#1f2328;color:#fff}',
      'color:#1f2328;border:1px solid #e3e5e9;border-radius:5px;padding:8px 9px;outline:none}',
      '.ano-pop textarea:focus{border-color:#1f2328}',
      '.ano-pop .btn{font-size:12px;padding:6px 13px;border-radius:5px;border:1px solid #e3e5e9;',
      'background:#fff;color:#3c4149;cursor:pointer}',
      '.ano-pop .btn.pri{background:#1f2328;border-color:#1f2328;color:#fff}',
      'border-left:1px solid #e3e5e9;box-shadow:-6px 0 24px rgba(16,24,40,.07);',
      '#anoDrawer .hd{padding:14px 16px;border-bottom:1px solid #eceef1;display:flex;align-items:center;',
      '#anoDrawer .hd b{font-size:13px;color:#1f2328;font-weight:600}',
      '#anoDrawer .hd .x{border:0;background:none;font-size:16px;color:#9aa0a8;cursor:pointer;line-height:1}',
      '#anoDrawer .empty{padding:34px 16px;text-align:center;color:#9aa0a8;font-size:12px;line-height:1.9}',
      '.ano-item{padding:11px 16px;border-bottom:1px solid #f2f3f5;position:relative}',
      '.ano-item:hover{background:#fafbfc}',
      '.ano-item .meta{display:flex;align-items:center;gap:6px;font-size:10.5px;color:#9aa0a8;margin-bottom:5px}',
      '.ano-item .tag{background:#f0f1f3;color:#5b6169;padding:1px 6px;border-radius:3px}',
      '.ano-item .cmt{font-size:12.5px;color:#1f2328;line-height:1.65;word-break:break-word}',
      '.ano-item.done .cmt{color:#a0a5ad;text-decoration:line-through}',
      '.ano-item .sel{font-size:10.5px;color:#b0b5bd;margin-top:5px;word-break:break-all;font-family:ui-monospace,Menlo,monospace}',
      '.ano-item .ops button{font-size:11px;color:#5b6169;background:none;border:0;padding:0;cursor:pointer}',
      '.ano-item .ops button:hover{color:#1f2328;text-decoration:underline}',
      '.ano-diff .o{color:#b0b5bd;text-decoration:line-through}',
      '.ano-diff .n{color:#1f2328}',
      '#anoDrawer .ft{padding:10px 16px;border-top:1px solid #eceef1;display:flex;gap:8px;flex-wrap:wrap}',
      '#anoDrawer .ft button{font-size:11.5px;padding:6px 11px;border:1px solid #e3e5e9;border-radius:5px;',
      'background:#fff;color:#3c4149;cursor:pointer}',
      '#anoDrawer .ft button:hover{background:#f4f5f7}',
      '.ano-edited{border-bottom:1px dotted #b9bfc7}',
      'background:#1f2328;color:#fff;font:12px/1.5 -apple-system,sans-serif;padding:7px 14px;',
      '[contenteditable="plaintext-only"],[contenteditable="true"]{outline:1.5px solid #2563eb!important;'
    ] },
    teaching: { label: '#9a8570', css: [
      'display:flex;align-items:center;gap:2px;background:#fff;border:1px solid #efe0ce;',
      'border-radius:8px;padding:4px;box-shadow:0 4px 16px rgba(60,38,16,.12)}',
      '#anoDock button{font:500 12px/1 inherit;color:#4a3626;background:none;border:0;border-radius:5px;',
      '#anoDock button:hover{background:#f7efe6}',
      '#anoDock button.on{background:#2a1b0e;color:#fff}',
      '#anoDock .sep{width:1px;height:16px;background:#f3eade;margin:0 3px}',
      '#anoDock .dot{width:6px;height:6px;border-radius:50%;background:#dcc7ae;flex:none}',
      'padding:1px 3px;border-radius:7px;background:#f3eade;color:#5c4632}',
      '#anoMini button{width:44px;height:44px;border-radius:50%;border:1px solid #efe0ce;background:#fff;',
      'color:#4a3626;cursor:pointer;box-shadow:0 4px 16px rgba(60,38,16,.16);display:flex;align-items:center;',
      '#anoMini button:hover{background:#f7efe6}',
      'background:#2a1b0e;color:#fff;font:500 10px/16px -apple-system,sans-serif;padding:0 4px}',
      'background:#2a1b0e;color:#fff;font-size:11.5px;padding:6px 12px;border-radius:5px;display:none}',
      'background:#fff;border:1px solid #efe0ce;border-radius:8px;padding:7px 8px 7px 12px;',
      'box-shadow:0 6px 20px rgba(60,38,16,.16);font:12px/1 -apple-system,"PingFang SC",sans-serif;color:#4a3626}',
      '#anoRev button{font:500 12px/1 inherit;color:#fff;background:#2a1b0e;border:0;border-radius:5px;',
      'outline:1.5px solid #b8430a;outline-offset:2px;border-radius:3px;background:rgba(184,67,10,.06)}',
      '.ano-pin{position:absolute;min-width:16px;height:16px;border-radius:4px;background:#2a1b0e;color:#fff;',
      '.ano-pin.done{background:#c9b49e}',
      '.ano-pop{position:fixed;z-index:2147483002;width:322px;background:#fff;border:1px solid #efe0ce;',
      'border-radius:8px;box-shadow:0 10px 34px rgba(60,38,16,.18);padding:12px}',
      '.ano-pop .t{font-size:11.5px;color:#8a7461;margin-bottom:7px;word-break:break-all;line-height:1.5}',
      '.ano-pop .chip{font-size:11px;padding:3px 9px;border-radius:11px;border:1px solid #efe0ce;',
      'background:#fff;color:#5c4632;cursor:pointer}',
      '.ano-pop .chip.on{background:#2a1b0e;border-color:#2a1b0e;color:#fff}',
      'color:#2a1b0e;border:1px solid #efe0ce;border-radius:5px;padding:8px 9px;outline:none}',
      '.ano-pop textarea:focus{border-color:#2a1b0e}',
      '.ano-pop .btn{font-size:12px;padding:6px 13px;border-radius:5px;border:1px solid #efe0ce;',
      'background:#fff;color:#4a3626;cursor:pointer}',
      '.ano-pop .btn.pri{background:#2a1b0e;border-color:#2a1b0e;color:#fff}',
      'border-left:1px solid #efe0ce;box-shadow:-6px 0 24px rgba(60,38,16,.07);',
      '#anoDrawer .hd{padding:14px 16px;border-bottom:1px solid #f3eade;display:flex;align-items:center;',
      '#anoDrawer .hd b{font-size:13px;color:#2a1b0e;font-weight:600}',
      '#anoDrawer .hd .x{border:0;background:none;font-size:16px;color:#9a8570;cursor:pointer;line-height:1}',
      '#anoDrawer .empty{padding:34px 16px;text-align:center;color:#9a8570;font-size:12px;line-height:1.9}',
      '.ano-item{padding:11px 16px;border-bottom:1px solid #f7efe6;position:relative}',
      '.ano-item:hover{background:#fffbf6}',
      '.ano-item .meta{display:flex;align-items:center;gap:6px;font-size:10.5px;color:#9a8570;margin-bottom:5px}',
      '.ano-item .tag{background:#f7efe6;color:#5c4632;padding:1px 6px;border-radius:3px}',
      '.ano-item .cmt{font-size:12.5px;color:#2a1b0e;line-height:1.65;word-break:break-word}',
      '.ano-item.done .cmt{color:#c4ad94;text-decoration:line-through}',
      '.ano-item .sel{font-size:10.5px;color:#c9b49e;margin-top:5px;word-break:break-all;font-family:ui-monospace,Menlo,monospace}',
      '.ano-item .ops button{font-size:11px;color:#5c4632;background:none;border:0;padding:0;cursor:pointer}',
      '.ano-item .ops button:hover{color:#2a1b0e;text-decoration:underline}',
      '.ano-diff .o{color:#c9b49e;text-decoration:line-through}',
      '.ano-diff .n{color:#2a1b0e}',
      '#anoDrawer .ft{padding:10px 16px;border-top:1px solid #f3eade;display:flex;gap:8px;flex-wrap:wrap}',
      '#anoDrawer .ft button{font-size:11.5px;padding:6px 11px;border:1px solid #efe0ce;border-radius:5px;',
      'background:#fff;color:#4a3626;cursor:pointer}',
      '#anoDrawer .ft button:hover{background:#f7efe6}',
      '.ano-edited{border-bottom:1px dotted #c4ad94}',
      'background:#2a1b0e;color:#fff;font:12px/1.5 -apple-system,sans-serif;padding:7px 14px;',
      '[contenteditable="plaintext-only"],[contenteditable="true"]{outline:1.5px solid #b8430a!important;'
    ] }
  };
  var theme = themes[script && script.getAttribute('data-annotate-theme')] || themes.printing;
  window.__annotateLoading = false;

  var PAGE = (location.pathname.split('/').pop() || 'index.html');
  /* 接口基址：优先用页面显式给的 window.__ANNOTATE_API__；否则按自己的
     <script src> 位置推断——脚本在 <基址>/js/annotate.js，接口就在 <基址>/api。
     这样站点挂在任意子路径（如 /miniapp/workbench-next/）下都不用改代码。
     两样都推不出来时才退回根路径 /api。 */
  var API = (function () {
    if (window.__ANNOTATE_API__) return String(window.__ANNOTATE_API__).replace(/\/+$/, '');
    try {
      var s = entryURL ? { src: entryURL } : document.currentScript, i, all;
      if (!s || !s.src) {
        all = document.getElementsByTagName('script');
        for (i = all.length - 1; i >= 0; i--) {
          if (/(^|\/)annotate\.js(\?|$)/.test(all[i].src || '')) { s = all[i]; break; }
        }
      }
      if (s && s.src) {
        var m = new URL(s.src, location.href).pathname.match(/^(.*)\/js\/annotate\.js$/);
        if (m) return (m[1] || '') + '/api';
      }
    } catch (e) { /* 老内核没有 URL 构造器，用默认值 */ }
    return '/api';
  })();
  /* 托管环境的反向代理要求每个请求都带访问码（?sharecode=…），
     少了就 403，浏览器还会把它报成 CORS 错。脚本自己发的 /api 请求
     不会继承页面地址里的参数，所以这里把页面上的查询串带上（去掉破缓存的 t / v）。 */
  var QS = (function () {
    var out = [];
    try {
      new URLSearchParams(location.search || '').forEach(function (v, k) {
        if (k !== 't' && k !== 'v' && v) out.push(k + '=' + encodeURIComponent(v));
      });
    } catch (e) { /* 老浏览器没有 URLSearchParams，本地打开也不需要 */ }
    return out.length ? '?' + out.join('&') : '';
  })();
  var LS_ANN = 'ano:anns';
  var LS_OVR = 'ano:ovrs';

  var state = { anns: [], ovrs: [], online: false, mode: 'idle' };
  var elFocus = null;      // 当前高亮的元素
  var pending = null;      // 待保存批注的目标元素
  var editing = null;      // 正在编辑的元素

  /* 老内核不支持 plaintext-only 时退回 true，避免整个元素变成不可编辑 */
  var CE_MODE = (function () {
    try {
      var d = document.createElement('div');
      d.setAttribute('contenteditable', 'plaintext-only');
      return d.contentEditable === 'plaintext-only' ? 'plaintext-only' : 'true';
    } catch (e) { return 'true'; }
  })();

  /* ------------------------------------------------------------ 小工具 */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function qsa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  function cssPath(el) {
    if (!el || el.nodeType !== 1) return '';
    var parts = [];
    var n = el;
    while (n && n.nodeType === 1 && n !== document.body && n !== document.documentElement) {
      if (n.id) { parts.unshift('#' + n.id); return parts.join(' > '); }
      var tag = n.tagName.toLowerCase();
      // 带上类名：既让路径可读，也避免 #content > div > div 这种一旦结构变动就指错的选择器
      var cls = Array.prototype.filter.call(n.classList || [], function (c) {
        return c.indexOf('ano-') !== 0 && c !== 'on' && c !== 'bad';
      }).slice(0, 2);
      if (cls.length) tag += '.' + cls.join('.');
      var p = n.parentElement;
      if (p) {
        var sib = Array.prototype.filter.call(p.children, function (c) {
          return c.tagName === n.tagName && (c.className || '') === (n.className || '');
        });
        if (sib.length > 1) tag += ':nth-of-type(' + (Array.prototype.filter.call(p.children, function (c) {
          return c.tagName === n.tagName;
        }).indexOf(n) + 1) + ')';
      }
      parts.unshift(tag);
      n = p;
    }
    return parts.join(' > ');
  }

  function byPath(sel) {
    if (!sel) return null;
    try { return document.querySelector(sel); } catch (e) { return null; }
  }

  function snippetOf(el) {
    var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (t) return t.slice(0, 90);
    var h = (el.outerHTML || '').replace(/\s+/g, ' ');
    return h.slice(0, 90);
  }

  function pageAnns() {
    return state.anns.filter(function (a) { return a.page === PAGE; });
  }
  function pageOvrs() {
    return state.ovrs.filter(function (o) { return o.page === PAGE; });
  }

  function toast(msg, kind) {
    var t = document.createElement('div');
    t.className = 'ano-toast' + (kind === 'err' ? ' err' : '');
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('out'); }, 1600);
    setTimeout(function () { t.remove(); }, 2100);
  }

  /* ------------------------------------------------------------ 持久化 */
  function withQs(u) {
    if (!QS) return u;
    return u + (u.indexOf('?') >= 0 ? '&' : '?') + QS.slice(1);
  }

  function api(method, url, body) {
    var h = { 'Content-Type': 'application/json' };
    /* 写接口要登录态（与 js/real.js 同一份 token）；读接口无 token 照样能看 */
    try {
      var t = sessionStorage.getItem('siyue_web_token') || '';
      if (t) h.Authorization = 'Bearer ' + t;
    } catch (e) { /* ignore */ }
    return fetch(withQs(API + url), {
      method: method,
      headers: h,
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function saveLocal() {
    try {
      localStorage.setItem(LS_ANN, JSON.stringify(state.anns));
      localStorage.setItem(LS_OVR, JSON.stringify(state.ovrs));
    } catch (e) { /* ignore */ }
  }

  function readLocal() {
    try {
      state.anns = JSON.parse(localStorage.getItem(LS_ANN) || '[]');
      state.ovrs = JSON.parse(localStorage.getItem(LS_OVR) || '[]');
    } catch (e) { state.anns = []; state.ovrs = []; }
  }

  /* 离线期间暂存在浏览器里的批注/改字：服务恢复后自动补传，避免白圈一轮 */
  function pendingLocal() {
    var anns = [], ovrs = [];
    try { anns = JSON.parse(localStorage.getItem(LS_ANN) || '[]') || []; } catch (e) { anns = []; }
    try { ovrs = JSON.parse(localStorage.getItem(LS_OVR) || '[]') || []; } catch (e) { ovrs = []; }
    return {
      anns: anns.filter(function (a) {
        return a && a.comment && typeof a.id === 'string' && a.id.charAt(0) === 'l';
      }),
      ovrs: ovrs.filter(function (o) { return o && o.selector && o.text != null; })
    };
  }

  function syncLocal() {
    var pend = pendingLocal();
    var haveAnn = {}, haveOvr = {};
    (state.anns || []).forEach(function (a) { haveAnn[a.page + '|' + a.selector + '|' + (a.comment || '')] = 1; });
    (state.ovrs || []).forEach(function (o) { haveOvr[o.page + '|' + o.selector] = 1; });

    var anns = pend.anns.filter(function (a) { return !haveAnn[a.page + '|' + a.selector + '|' + (a.comment || '')]; });
    var ovrs = pend.ovrs.filter(function (o) { return !haveOvr[o.page + '|' + o.selector]; });
    if (!anns.length && !ovrs.length) return Promise.resolve(0);

    var jobs = anns.map(function (a) {
      return api('POST', '/annotations', {
        page: a.page, selector: a.selector, snippet: a.snippet, tag: a.tag,
        comment: a.comment, x: a.x, y: a.y
      });
    }).concat(ovrs.map(function (o) {
      return api('POST', '/overrides', { page: o.page, selector: o.selector, text: o.text, original: o.original });
    }));

    return Promise.all(jobs.map(function (p) {
      return p.then(function () { return 1; }, function () { return 0; });
    })).then(function (rs) {
      var ok = rs.reduce(function (a, b) { return a + b; }, 0);
      if (ok === jobs.length) {
        try { localStorage.removeItem(LS_ANN); localStorage.removeItem(LS_OVR); } catch (e) { }
      }
      return ok;
    });
  }

  function load() {
    var http = location.protocol === 'http:' || location.protocol === 'https:';
    var ready = function (ok) {
      paint();
      applyOverrides();
      watchRerender();
      return ok;
    };
    if (!http) {
      // file:// 下 fetch 会被跨域策略挡掉，还会往控制台喷错误，直接走本地存储
      state.online = false;
      readLocal();
      return Promise.resolve(ready(false));
    }
    return api('GET', '/state').then(function (res) {
      state.online = true;
      state.anns = res.annotations || [];
      state.ovrs = res.overrides || [];
      return syncLocal().then(function (n) {
        if (!n) return true;
        return api('GET', '/state').then(function (r2) {
          state.anns = r2.annotations || [];
          state.ovrs = r2.overrides || [];
          setTimeout(function () { toast('已把本地暂存的 ' + n + ' 条内容补传到服务'); }, 700);
          return true;
        }, function () { return true; });
      });
    }).catch(function () {
      state.online = false;
      readLocal();
      return false;
    }).then(ready);
  }

  /* ------------------------------------------------------------ 文字覆盖 */
  var applying = false;

  function applyOverrides() {
    if (applying) return;
    applying = true;
    pageOvrs().forEach(function (o) {
      var el = byPath(o.selector);
      if (!el) return;
      var want = o.text;
      if (el.textContent !== want) {
        if (!el.__anoOrig) el.__anoOrig = el.textContent;
        el.textContent = want;
        el.classList.add('ano-edited');
        el.setAttribute('data-ano-edited', '1');
      }
    });
    applying = false;
  }

  function watchRerender() {
    var root = document.getElementById('content') || document.body;
    var timer = null;
    new MutationObserver(function () {
      clearTimeout(timer);
      timer = setTimeout(function () { applyOverrides(); drawPins(); }, 180);
    }).observe(root, { childList: true, subtree: true });
  }

  /* ------------------------------------------------------------ 样式 */
  var CSS = ''
    + '.ano-ui{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}'
    + '#anoDock{position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:2147483000;'
    + theme.css[0]
    + theme.css[1]
    + theme.css[2]
    + 'padding:7px 11px;cursor:pointer;display:flex;align-items:center;gap:5px;white-space:nowrap}'
    + theme.css[3]
    + theme.css[4]
    + theme.css[5]
    + theme.css[6]
    + '#anoDock .dot.ok{background:#1f9d63}'
    + '#anoCount{display:inline-block;min-width:15px;text-align:center;font-size:10.5px;'
    + theme.css[7]
    + '#anoDock button.on #anoCount{background:rgba(255,255,255,.22);color:#fff}'
    + '#anoMini{position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:2147483000;display:none}'
    + '#anoMini.on{display:block}'
    + theme.css[8]
    + theme.css[9]
    + 'justify-content:center;position:relative}'
    + theme.css[10]
    + '#anoMini .n{position:absolute;top:-3px;right:-3px;min-width:16px;height:16px;border-radius:8px;'
    + theme.css[11]
    + '#anoHint{position:fixed;left:50%;transform:translateX(-50%);bottom:66px;z-index:2147483000;'
    + theme.css[12]
    + '#anoHint.on{display:block}'
    /* 源码已更新提示（页面开着时改了 css/js，提示刷新） */
    + '#anoRev{position:fixed;right:18px;bottom:18px;z-index:2147483001;display:none;align-items:center;gap:8px;'
    + theme.css[13]
    + theme.css[14]
    + '#anoRev.on{display:flex}'
    + theme.css[15]
    + 'padding:6px 11px;cursor:pointer}'
    + '#anoRev button:hover{background:#000}'
    + '@media(max-width:520px){#anoRev{left:50%;right:auto;transform:translateX(-50%);bottom:68px}}'
    + '#anoBox{position:fixed;z-index:2147482998;display:none;pointer-events:none;'
    + theme.css[16]
    + '#anoBox.on{display:block}'
    + '#anoBox.bad{outline-color:#b4232a;background:rgba(180,35,42,.06)}'
    + '#anoPins{position:absolute;left:0;top:0;width:0;height:0;z-index:2147482999;pointer-events:none}'
    + theme.css[17]
    + 'font:500 10px/16px -apple-system,sans-serif;text-align:center;padding:0 3px;'
    + 'box-shadow:0 1px 4px rgba(0,0,0,.25);pointer-events:auto;cursor:pointer}'
    + theme.css[18]
    + '.ano-pin:hover{transform:scale(1.12)}'
    + theme.css[19]
    + theme.css[20]
    + theme.css[21]
    + '.ano-pop .chips{display:flex;gap:5px;margin-bottom:9px;flex-wrap:wrap}'
    + theme.css[22]
    + theme.css[23]
    + theme.css[24]
    + '.ano-pop textarea{width:100%;box-sizing:border-box;min-height:74px;resize:vertical;font:13px/1.6 inherit;'
    + theme.css[25]
    + theme.css[26]
    + '.ano-pop .acts{display:flex;justify-content:flex-end;gap:7px;margin-top:9px}'
    + theme.css[27]
    + theme.css[28]
    + theme.css[29]
    + '.ano-pop .btn:disabled{opacity:.45;cursor:default}'
    + '#anoDrawer{position:fixed;right:0;top:0;bottom:0;width:332px;z-index:2147483001;background:#fff;'
    + theme.css[30]
    + 'display:none;flex-direction:column}'
    + '#anoDrawer.on{display:flex}'
    + theme.css[31]
    + 'justify-content:space-between}'
    + theme.css[32]
    + theme.css[33]
    + '#anoDrawer .bd{flex:1;overflow:auto;padding:6px 0 20px}'
    + theme.css[34]
    + theme.css[35]
    + theme.css[36]
    + theme.css[37]
    + theme.css[38]
    + theme.css[39]
    + theme.css[40]
    + theme.css[41]
    + '.ano-item .ops{display:flex;gap:10px;margin-top:8px}'
    + theme.css[42]
    + theme.css[43]
    + '.ano-item .ops button.del:hover{color:#b4232a}'
    + '.ano-diff{font-size:11.5px;line-height:1.6;margin-top:4px}'
    + theme.css[44]
    + theme.css[45]
    + theme.css[46]
    + theme.css[47]
    + theme.css[48]
    + theme.css[49]
    /* 手机：列表抽屉原来固定 332px，在 390/320 的屏上会把页面压成一条缝（320 还直接超宽），改整屏 */
    + '@media(max-width:520px){'
    + '#anoDrawer{width:100%;max-width:100%;border-left:0;box-shadow:none}'
    + '#anoDrawer .hd{padding:12px 14px}'
    + '#anoDrawer .bd{padding:4px 0 16px}'
    + '.ano-item{padding:12px 14px}'
    + '#anoDrawer .ft{padding:10px 14px calc(10px + env(safe-area-inset-bottom))}'
    + '#anoDrawer .ft button{flex:1 1 auto}'
    + '#anoDock{max-width:calc(100vw - 16px);bottom:calc(12px + env(safe-area-inset-bottom))}'
    + '#anoDock button{font-size:11.5px;padding:6px 9px}'
    /* 写批注的气泡固定 322px，在 320 屏上会顶出屏幕右边 */
    + '.ano-pop{left:10px!important;right:10px!important;width:auto!important;max-height:56vh;overflow:auto}'
    + '.ano-toast{bottom:calc(78px + env(safe-area-inset-bottom));max-width:calc(100vw - 32px)}'
    + '}'
    + theme.css[50]
    + '.ano-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:112px;z-index:2147483003;'
    + theme.css[51]
    + 'border-radius:5px;transition:opacity .35s,transform .35s}'
    + '.ano-toast.err{background:#b4232a}'
    + '.ano-toast.out{opacity:0;transform:translate(-50%,6px)}'
    + 'body.ano-picking #content *{cursor:crosshair!important}'
    + 'body.ano-editing #content *{cursor:text!important}'
    + theme.css[52]
    + 'outline-offset:2px;background:rgba(37,99,235,.04)}';

  /* ------------------------------------------------------------ DOM */
  var ICON = {
    pen: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    text: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 6h16M9 6v13M15 6v13"/></svg>',
    list: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>'
  };
  var TAGS = [['copy', '文案'], ['layout', '布局'], ['interact', '交互'], ['data', '数据'], ['bug', '问题']];
  var TAG_LABEL = { copy: '文案', layout: '布局', interact: '交互', data: '数据', bug: '问题', other: '其它' };

  function build() {
    var style = document.createElement('style');
    style.id = 'anoStyle';
    style.textContent = CSS;
    document.head.appendChild(style);

    var wrap = document.createElement('div');
    wrap.className = 'ano-ui';
    wrap.innerHTML = ''
      + '<div id="anoPins"></div>'
      + '<div id="anoBox"></div>'
      + '<div id="anoHint"></div>'
      + '<div id="anoDock">'
      + '  <button data-m="annotate" title="Alt+A">' + ICON.pen + '<span>批注</span></button>'
      + '  <button data-m="edit" title="Alt+E">' + ICON.text + '<span>改字</span></button>'
      + '  <span class="sep"></span>'
      + '  <button data-act="list" title="Alt+L">' + ICON.list + '<span>列表</span><i id="anoCount">0</i></button>'
      + '  <span class="sep"></span>'
      + '  <button data-act="state" title="保存状态" style="cursor:default;padding:7px 8px">'
      + '    <i class="dot" id="anoDot"></i></button>'
      + '  <button data-act="min" title="收起">—</button>'
      + '</div>'
      + '<div id="anoMini"><button data-act="expand" title="展开批注工具">' + ICON.pen
      + '<i class="n" id="anoMiniCount">0</i></button></div>'
      + '<div id="anoRev"><span>页面已更新</span><button data-act="reload">刷新看新版</button></div>'
      + '<div id="anoDrawer">'
      + '  <div class="hd"><b>批注列表 · <span id="anoPageName"></span></b>'
      + '    <button class="x" data-act="closeList">×</button></div>'
      + '  <div class="bd" id="anoBody"></div>'
      + '  <div class="ft">'
      + '    <button data-act="export">下载 JSON</button>'
      + '    <button data-act="resetOvr">还原本页改字</button>'
      + '    <button data-act="resetAnn">清空本页批注</button>'
      + '  </div>'
      + '</div>';
    document.body.appendChild(wrap);

    qsa('#anoDock button[data-m]').forEach(function (b) {
      b.addEventListener('click', function () { setMode(state.mode === b.dataset.m ? 'idle' : b.dataset.m); });
    });
    qsa('#anoDock button[data-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = b.dataset.act;
        if (a === 'list') toggleDrawer();
        if (a === 'closeList') toggleDrawer(false);
        if (a === 'export') exportJson();
        if (a === 'resetOvr') resetOverrides();
        if (a === 'resetAnn') clearAnnotations();
        if (a === 'min') setMin(true);
        if (a === 'expand') setMin(false);
      });
    });

    document.querySelector('#anoMini button').addEventListener('click', function () { setMin(false); });
    var rv = document.querySelector('#anoRev button');
    if (rv) rv.addEventListener('click', function () {
      location.reload();
    });
    try {
      if (localStorage.getItem('ano:min') === '1') setMin(true, true);
    } catch (e) { /* ignore */ }

    document.addEventListener('mousemove', onMove, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', function () { requestAnimationFrame(drawPins); }, true);
    window.addEventListener('resize', function () { requestAnimationFrame(drawPins); });
  }

  function setMin(on, silent) {
    var dock = document.getElementById('anoDock');
    var mini = document.getElementById('anoMini');
    if (!dock || !mini) return;
    dock.style.display = on ? 'none' : 'flex';
    mini.classList.toggle('on', !!on);
    if (!silent) { try { localStorage.setItem('ano:min', on ? '1' : '0'); } catch (e) { } }
  }

  /* ------------------------------------------------------------ 模式 */
  function setMode(m, force) {
    if (editing) commitEdit(editing);
    var next = m || 'idle';
    if (!force && next === state.mode) next = 'idle';   // 再按一次同一个键 = 退出
    state.mode = next;
    qsa('#anoDock button[data-m]').forEach(function (b) {
      b.classList.toggle('on', b.dataset.m === state.mode);
    });
    document.body.classList.toggle('ano-picking', state.mode === 'annotate');
    document.body.classList.toggle('ano-editing', state.mode === 'edit');

    var hint = document.getElementById('anoHint');
    if (state.mode === 'annotate') {
      hint.textContent = '批注模式 · 点击任意元素写意见（Esc 退出）';
      hint.classList.add('on');
    } else if (state.mode === 'edit') {
      hint.textContent = '改字模式 · 点文字直接编辑，回车或点别处保存（Esc 退出）';
      hint.classList.add('on');
    } else {
      hint.classList.remove('on');
      hideBox();
    }
    if (state.mode === 'idle') closePop();
  }

  function hideBox() {
    var b = document.getElementById('anoBox');
    if (b) b.classList.remove('on', 'bad');
    elFocus = null;
  }

  function drawBox(el, bad) {
    var b = document.getElementById('anoBox');
    if (!b || !el) return;
    var r = el.getBoundingClientRect();
    if (!r.width && !r.height) { hideBox(); return; }
    b.style.left = (r.left - 2) + 'px';
    b.style.top = (r.top - 2) + 'px';
    b.style.width = r.width + 'px';
    b.style.height = r.height + 'px';
    b.classList.add('on');
    b.classList.toggle('bad', !!bad);
    elFocus = el;
  }

  function onMove(e) {
    if (state.mode === 'idle') return;
    var t = e.target;
    if (!t || t.nodeType !== 1 || t.closest('.ano-ui')) { return; }
    if (t.closest('#anoPins')) return;
    drawBox(t, false);
  }

  /* ------------------------------------------------------------ 点击拦截 */
  function onClick(e) {
    if (state.mode === 'idle') return;
    var t = e.target;
    if (!t || t.nodeType !== 1) return;
    if (t.closest('.ano-ui')) return;

    e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();

    if (state.mode === 'annotate') openPop(t);
    else if (state.mode === 'edit') beginEdit(pickLeaf(t));
  }

  function pickLeaf(el) {
    if (!el) return null;
    if (el.children.length === 0) return (el.textContent || '').trim() ? el : null;
    var found = null;
    (function walk(n) {
      if (found) return;
      for (var i = 0; i < n.children.length && !found; i++) {
        var c = n.children[i];
        var tg = c.tagName;
        if (tg === 'SCRIPT' || tg === 'STYLE' || tg === 'SVG' || tg === 'svg') continue;
        if (c.children.length === 0) {
          if ((c.textContent || '').trim()) found = c;
        } else {
          walk(c);
        }
      }
    })(el);
    return found;
  }

  /* ------------------------------------------------------------ 批注弹窗 */
  function openPop(target) {
    closePop();
    pending = target;
    drawBox(target, false);

    var r = target.getBoundingClientRect();
    var pop = document.createElement('div');
    pop.className = 'ano-pop ano-ui';
    pop.id = 'anoPop';
    pop.innerHTML = ''
      + '<div class="t">' + (target.tagName.toLowerCase()) + ' · ' + esc(snippetOf(target)) + '</div>'
      + '<div class="chips">' + TAGS.map(function (t, i) {
        return '<button class="chip' + (i === 0 ? ' on' : '') + '" data-tag="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</div>'
      + '<textarea id="anoText" placeholder="这里要改成什么？（Enter 保存，Shift+Enter 换行）"></textarea>'
      + '<div class="acts"><button class="btn" data-act="cancel">取消</button>'
      + '<button class="btn pri" data-act="save">保存</button></div>';
    document.body.appendChild(pop);

    var w = 322, h = pop.offsetHeight || 190;
    var left = clamp(r.left, 12, window.innerWidth - w - 12);
    var top = r.bottom + 8;
    if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - h - 8);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';

    /* 手机上键盘一弹，visualViewport 变矮，固定定位的气泡会整块落到键盘后面。
       键盘开一次就把它顶到可视区里，别让人一边打字一边看不见自己写什么。 */
    var vv = window.visualViewport;
    if (vv) {
      pop._vvFit = function () {
        if (!document.getElementById('anoPop')) return;
        var bottom = vv.offsetTop + vv.height - 10;
        var cur = parseFloat(pop.style.top) || 0;
        var hh = pop.offsetHeight || h;
        if (cur + hh > bottom) {
          pop.style.top = Math.max(vv.offsetTop + 8, bottom - hh) + 'px';
        }
      };
      vv.addEventListener('resize', pop._vvFit);
      vv.addEventListener('scroll', pop._vvFit);
    }

    var ta = pop.querySelector('#anoText');
    setTimeout(function () { ta.focus(); if (pop._vvFit) pop._vvFit(); }, 30);

    pop.querySelectorAll('.chip').forEach(function (c) {
      c.addEventListener('click', function () {
        pop.querySelectorAll('.chip').forEach(function (x) { x.classList.remove('on'); });
        c.classList.add('on');
        ta.focus();
      });
    });
    pop.querySelector('[data-act="cancel"]').addEventListener('click', closePop);
    pop.querySelector('[data-act="save"]').addEventListener('click', saveAnn);
    ta.addEventListener('keydown', function (ev) {
      /* 中文输入法选词时的回车：keyCode 229 或 isComposing，别当成"提交" */
      if (ev.isComposing || ev.keyCode === 229) return;
      if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); saveAnn(); }
      if (ev.key === 'Escape') { ev.preventDefault(); closePop(); }
    });
  }

  function closePop() {
    var p = document.getElementById('anoPop');
    if (p) {
      if (p._vvFit && window.visualViewport) {
        window.visualViewport.removeEventListener('resize', p._vvFit);
        window.visualViewport.removeEventListener('scroll', p._vvFit);
      }
      p.remove();
    }
    pending = null;
    hideBox();
  }

  function saveAnn() {
    var pop = document.getElementById('anoPop');
    if (!pop || !pending) return;
    var ta = pop.querySelector('#anoText');
    var text = (ta.value || '').trim();
    if (!text) { ta.focus(); return; }
    var chip = pop.querySelector('.chip.on');
    var tag = chip ? chip.dataset.tag : 'other';
    var target = pending;
    var sel = cssPath(target);
    var rect = target.getBoundingClientRect();
    var payload = {
      page: PAGE, selector: sel, snippet: snippetOf(target), tag: tag, comment: text,
      x: Math.round(rect.left + window.scrollX), y: Math.round(rect.top + window.scrollY)
    };

    function done(item) {
      state.anns.push(item);
      if (!state.online) saveLocal();
      closePop();
      paint();
      toast(state.online ? '批注已保存' : '已存到浏览器本地（未连接服务）', state.online ? '' : 'err');
    }

    if (state.online) {
      api('POST', '/annotations', payload).then(function (res) { done(res.item); })
        .catch(function () { state.online = false; done(localItem(payload)); });
    } else {
      done(localItem(payload));
    }
  }

  function localItem(p) {
    return Object.assign({}, p, {
      id: 'l' + Date.now() + Math.floor(Math.random() * 999),
      at: new Date().toLocaleString('zh-CN', { hour12: false }),
      status: 'open'
    });
  }

  /* ------------------------------------------------------------ 改字 */
  function beginEdit(el) {
    if (!el) return;
    if (editing && editing !== el) commitEdit(editing);
    if (editing === el) return;

    el.__anoSel = cssPath(el);
    el.__anoOrig = el.__anoOrig || el.textContent;
    el.setAttribute('contenteditable', CE_MODE);
    editing = el;
    drawBox(el, false);
    el.focus();

    var sel = window.getSelection();
    var range = document.createRange();
    range.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(range);

    el.addEventListener('keydown', onEditKey, true);
    el.addEventListener('blur', onEditBlur);
  }

  function onEditKey(ev) {
    if (ev.isComposing || ev.keyCode === 229) return;   /* 输入法选词回车不提交 */
    if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); commitEdit(ev.currentTarget); }
    if (ev.key === 'Escape') { ev.preventDefault(); ev.currentTarget.textContent = ev.currentTarget.__anoOrig; commitEdit(ev.currentTarget, true); }
  }

  function onEditBlur(ev) { commitEdit(ev.currentTarget); }

  function commitEdit(el, revert) {
    if (!el || editing !== el) return;
    el.removeEventListener('keydown', onEditKey, true);
    el.removeEventListener('blur', onEditBlur);
    el.removeAttribute('contenteditable');
    editing = null;

    var sel = el.__anoSel;
    var orig = el.__anoOrig;
    var text = revert ? orig : el.textContent;

    if (text === null || text === undefined) return;

    if (text === orig) {
      el.classList.remove('ano-edited');
      removeOverride(sel, true);
      return;
    }

    el.textContent = text;
    el.classList.add('ano-edited');
    var page = PAGE;

    if (state.online) {
      api('POST', '/overrides', { page: page, selector: sel, text: text, original: orig })
        .then(function () { refreshOverrides(); toast('文字已保存'); })
        .catch(function () { state.online = false; localOverride(page, sel, text, orig); });
    } else {
      localOverride(page, sel, text, orig);
      toast('已存到浏览器本地（未连接服务）', 'err');
    }
  }

  function localOverride(page, sel, text, orig) {
    state.ovrs = state.ovrs.filter(function (o) { return !(o.page === page && o.selector === sel); });
    state.ovrs.push({ page: page, selector: sel, text: text, original: orig, at: Date.now() });
    saveLocal();
    paint();
  }

  function removeOverride(sel, silent) {
    if (state.online) {
      api('DELETE', '/overrides?page=' + encodeURIComponent(PAGE) + '&selector=' + encodeURIComponent(sel))
        .then(function () { refreshOverrides(); if (!silent) toast('已还原'); })
        .catch(function () { /* ignore */ });
    } else {
      state.ovrs = state.ovrs.filter(function (o) { return !(o.page === PAGE && o.selector === sel); });
      saveLocal();
      paint();
    }
  }

  function refreshOverrides() {
    return api('GET', '/state').then(function (res) {
      state.anns = res.annotations || [];
      state.ovrs = res.overrides || [];
      paint();
    }).catch(function () { });
  }

  /* ------------------------------------------------------------ 图钉 & 列表 */
  function drawPins() {
    var box = document.getElementById('anoPins');
    if (!box) return;
    box.innerHTML = '';
    var list = pageAnns();
    /* 已处理的批注不再占页面（只在列表里可查），避免改完后图钉仍挂在页面上 */
    list = list.filter(function (a) { return a.status !== 'done'; });
    list.forEach(function (a, i) {
      var el = byPath(a.selector);
      /* 目标元素已被删掉（结构改了）：不画图钉，否则会落到旧坐标上压住别的内容；
         批注本身仍留在列表里，点开能看到「元素已不存在」*/
      if (!el) return;
      var r = el.getBoundingClientRect();
      var x = r.left + window.scrollX - 7;
      var y = r.top + window.scrollY - 7;
      if (x == null) return;
      /* 元素被删掉后图钉会落到存下来的旧坐标上，窄屏时会撑出横向滚动，夹回可视区 */
      var maxX = document.documentElement.clientWidth - 22;
      x = Math.min(Math.max(0, x), maxX < 0 ? 0 : maxX);
      var pin = document.createElement('div');
      pin.className = 'ano-pin' + (a.status === 'done' ? ' done' : '');
      pin.textContent = i + 1;
      pin.style.left = x + 'px';
      pin.style.top = y + 'px';
      pin.title = a.comment;
      pin.addEventListener('click', function (e) {
        e.stopPropagation();
        focusAnn(a);
      });
      box.appendChild(pin);
    });
  }

  function focusAnn(a) {
    var el = byPath(a.selector);
    if (!el) { toast('元素已不存在（页面结构变了）', 'err'); return; }
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    setTimeout(function () { drawBox(el, true); setTimeout(hideBox, 1400); }, 260);
    toggleDrawer(true);
  }

  function paint() {
    var n = pageAnns().length;
    var c = document.getElementById('anoCount');
    if (c) c.textContent = n;
    var mc = document.getElementById('anoMiniCount');
    if (mc) mc.textContent = n;
    var dot = document.getElementById('anoDot');
    if (dot) {
      dot.classList.toggle('ok', state.online);
      dot.title = state.online ? '已连接保存服务' : '离线（仅存浏览器本地）';
    }
    var pn = document.getElementById('anoPageName');
    if (pn) pn.textContent = PAGE;
    renderDrawer();
    drawPins();
  }

  function renderDrawer() {
    var body = document.getElementById('anoBody');
    if (!body) return;
    var as = pageAnns();
    var os = pageOvrs();
    if (!as.length && !os.length) {
      body.innerHTML = '<div class="empty">本页还没有批注。<br>按 Alt+A 进入批注模式，<br>点页面上的元素就能写一句话。</div>';
      return;
    }
    var html = '';
    if (as.length) {
      html += as.map(function (a, i) {
        return '<div class="ano-item' + (a.status === 'done' ? ' done' : '') + '" data-id="' + a.id + '">'
          + '<div class="meta"><span class="tag">' + (TAG_LABEL[a.tag] || '其它') + '</span>'
          + '<span>#' + (i + 1) + '</span><span>' + esc((a.at || '').slice(5, 16)) + '</span></div>'
          + '<div class="cmt">' + esc(a.comment) + '</div>'
          + '<div class="sel">' + esc(a.selector) + '</div>'
          + '<div class="ops"><button data-op="locate" data-id="' + a.id + '">定位</button>'
          + '<button data-op="toggle" data-id="' + a.id + '">' + (a.status === 'done' ? '标记未处理' : '标记已处理') + '</button>'
          + '<button data-op="del" class="del" data-id="' + a.id + '">删除</button></div>'
          + '</div>';
      }).join('');
    }
    if (os.length) {
      html += '<div style="padding:9px 16px 4px;font-size:11px;color:' + theme.label + '">文字修改（刷新后自动套用）</div>';
      html += os.map(function (o) {
        return '<div class="ano-item">'
          + '<div class="meta"><span class="tag">改字</span><span>' + esc((o.at || '').toString().slice(5, 16)) + '</span></div>'
          + '<div class="ano-diff"><div class="o">' + esc(o.original || '（空）') + '</div>'
          + '<div class="n">' + esc(o.text) + '</div></div>'
          + '<div class="sel">' + esc(o.selector) + '</div>'
          + '<div class="ops"><button data-op="restore" data-sel="' + esc(o.selector) + '">还原</button></div>'
          + '</div>';
      }).join('');
    }
    body.innerHTML = html;

    body.querySelectorAll('[data-op]').forEach(function (b) {
      b.addEventListener('click', function () {
        var op = b.dataset.op;
        if (op === 'restore') {
          var el = byPath(b.dataset.sel);
          var o = state.ovrs.filter(function (x) { return x.page === PAGE && x.selector === b.dataset.sel; })[0];
          if (el && o) {
            el.textContent = o.original;
            el.classList.remove('ano-edited');
          }
          removeOverride(b.dataset.sel);
          return;
        }
        var a = state.anns.filter(function (x) { return x.id === b.dataset.id; })[0];
        if (!a) return;
        if (op === 'locate') return focusAnn(a);
        if (op === 'del') {
          if (state.online) {
            api('DELETE', '/annotations/' + a.id).then(function () {
              state.anns = state.anns.filter(function (x) { return x.id !== a.id; });
              paint();
            });
          } else {
            state.anns = state.anns.filter(function (x) { return x.id !== a.id; });
            saveLocal(); paint();
          }
          return;
        }
        if (op === 'toggle') {
          var next = a.status === 'done' ? 'open' : 'done';
          if (state.online) {
            api('PATCH', '/annotations/' + a.id, { status: next }).then(function () {
              a.status = next; paint();
            });
          } else {
            a.status = next; saveLocal(); paint();
          }
        }
      });
    });
  }

  function toggleDrawer(force) {
    var d = document.getElementById('anoDrawer');
    if (!d) return;
    var on = force === undefined ? !d.classList.contains('on') : force;
    d.classList.toggle('on', on);
    if (on) renderDrawer();
  }

  /* ------------------------------------------------------------ 杂项动作 */
  function exportJson() {
    var data = { page: PAGE, annotations: pageAnns(), overrides: pageOvrs() };
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'annotations-' + PAGE.replace('.html', '') + '.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
  }

  function resetOverrides() {
    if (!confirm('还原本页全部文字修改？')) return;
    var list = pageOvrs();
    list.forEach(function (o) {
      var el = byPath(o.selector);
      if (el && o.original != null) { el.textContent = o.original; el.classList.remove('ano-edited'); }
    });
    if (state.online) {
      Promise.all(list.map(function (o) {
        return api('DELETE', '/overrides?page=' + encodeURIComponent(PAGE) + '&selector=' + encodeURIComponent(o.selector));
      })).then(refreshOverrides).catch(function () { });
    } else {
      state.ovrs = state.ovrs.filter(function (o) { return o.page !== PAGE; });
      saveLocal(); paint();
    }
  }

  function clearAnnotations() {
    if (!confirm('清空本页全部批注？此操作不可撤销。')) return;
    var list = pageAnns();
    if (state.online) {
      Promise.all(list.map(function (a) { return api('DELETE', '/annotations/' + a.id); }))
        .then(function () {
          state.anns = state.anns.filter(function (a) { return a.page !== PAGE; });
          paint();
        }).catch(function () { });
    } else {
      state.anns = state.anns.filter(function (a) { return a.page !== PAGE; });
      saveLocal(); paint();
    }
  }

  function onKey(e) {
    // macOS 上按 Option 会改写 e.key（Alt+A 得到 "å"），必须用 e.code 判断
    if (e.altKey && !e.metaKey && !e.ctrlKey) {
      var code = e.code || '';
      if (code === 'KeyA') { e.preventDefault(); setMode('annotate'); return; }
      if (code === 'KeyE') { e.preventDefault(); setMode('edit'); return; }
      if (code === 'KeyL') { e.preventDefault(); toggleDrawer(); return; }
      var k = (e.key || '').toLowerCase();
      if (k === 'a' || k === 'e' || k === 'l') {
        e.preventDefault();
        if (k === 'a') setMode('annotate'); else if (k === 'e') setMode('edit'); else toggleDrawer();
        return;
      }
    }
    if (e.key === 'Escape') {
      if (editing) { commitEdit(editing, true); return; }
      if (document.getElementById('anoPop')) { closePop(); return; }
      if (state.mode !== 'idle') { setMode('idle'); return; }
    }
  }

  /* ------------------------------------------------------------ 启动 */
  function watchRevision() {
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    var box = document.getElementById('anoRev');
    var currentRevision = null;
    var pending = false;

    function poll() {
      if (document.hidden || pending) return;
      pending = true;
      fetch(API + '/revision' + QS, { cache: 'no-store' }).then(function (response) {
        if (response.ok) return response.json();
      }).then(function (data) {
        if (!data || typeof data.v !== 'string' || !data.v) return;
        if (currentRevision === null) currentRevision = data.v;
        box.classList.toggle('on', data.v !== currentRevision);
      }).catch(function () { /* 连接暂时不可用，保留上次确认的版本。 */ }).finally(function () {
        pending = false;
      });
    }

    poll();
    setInterval(poll, 15000);
    document.addEventListener('visibilitychange', poll);
  }

  function boot() {
    build();
    load().then(function (ok) {
      if (!ok) {
        var d = document.getElementById('anoDot');
        if (d) d.title = '未连接保存服务（双击 html 打开时会这样）';
      }
    });
    watchRevision();
  }

  window.Annotator = {
    get state() { return state; },
    mode: function (m) { setMode(m, true); },
    open: function () { toggleDrawer(true); },
    refresh: function () { return load(); },
    applyOverrides: applyOverrides,
    pathOf: cssPath,
    page: PAGE
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
