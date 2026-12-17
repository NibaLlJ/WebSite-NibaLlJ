/* tool/boot.js — ядро. Одна строка в <head> без defer.
Тема до отрисовки · BASE · cfg · theme/icons · ui · шина с replay · probe ассетов.
API: MK { base, version, baseReady, ready, cfg, on, emit, esc, each, emoji*, icon, glyphs,
probe, abs, reduced, setTheme, hydrate, reveal, externalLinks, applyCfg, toast, copy, fmt, setAcc, count } */
(function () {
    "use strict";
    if (window.NB_BOOT) return;
    window.NB_BOOT = true;
    var self = document.currentScript;
    if (!self) { var ls = document.getElementsByTagName("script"); for (var i = ls.length - 1; i >= 0; i--) { if (ls[i].src && /boot\.js(\?|#|$)/.test(ls[i].src)) { self = ls[i]; break; } } }
    var BASE = document.baseURI;
    try { if (self && self.src) BASE = new URL("..", self.src).href; } catch (e) { }
    if (BASE.charAt(BASE.length - 1) !== "/") BASE += "/";
    window.NB_BASE = window.NB_BASE || BASE;
    var root = document.documentElement;
    var theme = "dark";
    try { if (localStorage.getItem("nb-theme") === "light") theme = "light"; } catch (e) { }
    root.setAttribute("data-theme", theme);
    if (!root.style.getPropertyValue("--header-h")) root.style.setProperty("--header-h", "76px");
    var V = "?v=2";
    function link(id, href, rel) {
        if (document.getElementById(id)) return;
        var l = document.createElement("link");
        l.id = id; l.rel = rel || "stylesheet"; l.href = href;
        if (rel === "preconnect") l.crossOrigin = "";
        document.head.appendChild(l);
    }
    link("nb-pc1", "https://fonts.googleapis.com", "preconnect");
    link("nb-pc2", "https://fonts.gstatic.com", "preconnect");
    link("nb-fonts", "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700;800&family=Manrope:wght@400;500;600;700;800&display=swap");
    link("nb-theme", BASE + "tool/theme.css" + V);
    link("nb-icons", BASE + "tool/icons.css" + V);
    /* шина: последнее значение replay'ится поздним подписчикам */
    var bus = document.createDocumentFragment(), last = {};
    function on(n, f) { bus.addEventListener(n, function (e) { f(e.detail); }); if (n in last) { var d = last[n]; queueMicrotask(function () { f(d); }); } }
    function emit(n, d) { last[n] = d; try { bus.dispatchEvent(new CustomEvent(n, { detail: d })); } catch (e) { } }
    function each(l, f) { Array.prototype.forEach.call(l || [], f); }
    function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function emojiFile(n) { var m = (window.NB && window.NB.emoji) || {}; var v = String(m[n] || n || ""); if (!v) return ""; if (!/\.(png|gif|webp)$/i.test(v)) v += ".png"; return v; }
    function emojiURL(n) { var f = emojiFile(n); return f ? "https://cdn.discordapp.com/emojis/" + f : ""; }
    function emojiImg(u, s) { return '<img class="mk-emoji" src="' + u + '" width="' + s + '" height="' + s + '" alt="" loading="lazy" decoding="async" style="--es:' + s + 'px">'; }
    function emoji(n, s) { var u = emojiURL(n); return u ? emojiImg(u, s || 18) : ""; }
    var G = {
        shield: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>',
        clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.4V12l3.2 2"/>',
        cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
        database: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
        book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M9 3v14"/>',
        list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
        branch: '<circle cx="7" cy="5.5" r="2.5"/><circle cx="7" cy="18.5" r="2.5"/><circle cx="17" cy="9.5" r="2.5"/><path d="M7 8v8M17 12c0 3-3 4-6 4"/>',
        archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12.5h4"/>',
        user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1.2-3.6 3.8-5.5 7-5.5s5.8 1.9 7 5.5"/>',
        bolt: '<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z"/>',
        wrench: '<path d="M15.5 3.5a5.5 5.5 0 0 0-6.8 6.8L3 16v5h5l5.7-5.7a5.5 5.5 0 0 0 6.8-6.8l-3.2 3.2-3-3z"/>',
        bug: '<rect x="8" y="7" width="8" height="12" rx="4"/><path d="M8 11H4M20 11h-4M8 16H4.5M19.5 16H16M9 7 7.5 4.5M15 7l1.5-2.5M12 19v3"/>',
        flag: '<path d="M5 21V4M5 4h11l-2 3.5L16 11H5"/>',
        check: '<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>',
        ban: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
        scale: '<path d="M12 3v18M7 21h10M4 8h16M4 8l-2.5 6h5zM20 8l2.5 6h-5z"/>',
        key: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M15.5 12v2.5"/>',
        info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h.01"/>',
        eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
        edit: '<path d="M4 20h4L20 8l-4-4L4 16z"/><path d="M14 6l4 4"/>',
        trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
        alert: '<path d="M12 3 22 20H2z"/><path d="M12 9v5M12 17h.01"/>',
        heart: '<path d="M12 20s-7-4.4-7-9.5A4 4 0 0 1 12 8a4 4 0 0 1 7 2.5C19 15.6 12 20 12 20z"/>',
        spark: '<path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z"/>',
        lock: '<rect x="4.5" y="10" width="15" height="10.5" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
        layers: '<path d="M12 3 3 7.5l9 4.5 9-4.5z"/><path d="M3 12.5 12 17l9-4.5M3 17 12 21.5 21 17"/>',
        star: '<path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.4l6-.8z"/>',
        compass: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5 13 13l-4.5 2.5L11 11z"/>',
        calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
        gauge: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4.5-6"/><circle cx="12" cy="18" r="1.4"/>',
        cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
        code: '<path d="M9 7 4 12l5 5M15 7l5 5-5 5"/>',
        message: '<path d="M4 5h16v11H9l-5 4z"/>',
        gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13"/><path d="M12 8S10.5 3 8 4.5 9.5 8 12 8zM12 8s1.5-5 4-3.5S14.5 8 12 8z"/>',
        dot: '<circle cx="12" cy="12" r="4"/>',
        filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
        copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>',
        link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
        wave: '<path d="M2 12h3l2-6 3 12 3-9 2 5h7"/>',
        temp: '<path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0z"/>',
        uv: '<path d="M9 3h6l-1 5h-4z"/><path d="M10 8h4v13h-4z"/>',
        radio: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M7 9 17 4"/><circle cx="8" cy="14.5" r="2.5"/><path d="M14 13h4M14 16.5h4"/>',
        orb: '<circle cx="12" cy="12" r="5"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
        terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/>'
    };
    function svgIcon(n, s) {
        var b = G[n] || G.dot;
        return '<span class="mk-ico" style="--is:' + s + 'px" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + b + "</svg></span>";
    }
    function icon(slot, s) {
        s = s || 16;
        var m = (window.NB && window.NB.icons) || {}, spec = String(m[slot] || "svg:dot");
        if (/^\d+\.(png|gif|webp)$/i.test(spec)) return emojiImg("https://cdn.discordapp.com/emojis/" + spec, s);
        if (spec.indexOf("emoji:") === 0) { var u = emojiURL(spec.slice(6)); return u ? emojiImg(u, s) : svgIcon("dot", s); }
        if (spec.indexOf("svg:") === 0) return svgIcon(spec.slice(4), s);
        if (G[spec]) return svgIcon(spec, s);
        var u2 = emojiURL(spec); return u2 ? emojiImg(u2, s) : svgIcon("dot", s);
    }
    /* общий probing ассетов с кэшем */
    var pc = {};
    function probe(path, exts) {
        exts = exts || [".png", ".webp", ".jpg", ".jpeg"];
        var clean = String(path || "").replace(/\.(png|webp|jpe?g|gif)$/i, "");
        var key = clean + "|" + exts.join(",");
        if (pc[key]) return pc[key];
        pc[key] = new Promise(function (res) {
            var i = 0;
            (function next() {
                if (i >= exts.length) { res(null); return; }
                var p = new Image();
                p.onload = function () { res(p.src); };
                p.onerror = function () { i++; next(); };
                p.src = BASE + clean + exts[i];
            })();
        });
        return pc[key];
    }
    var cfgReady = window.NB ? Promise.resolve(window.NB) : new Promise(function (res) {
        var s = document.createElement("script"); s.src = BASE + "cfg.js" + V;
        s.onload = function () { res(window.NB || {}); }; s.onerror = function () { res({}); };
        document.head.appendChild(s);
    });
    var domReady = document.readyState === "loading" ? new Promise(function (r) { document.addEventListener("DOMContentLoaded", r, { once: true }); }) : Promise.resolve();
    var uiReady = new Promise(function (res) {
        if (window.NB_UI) { res(); return; }
        var s = document.createElement("script"); s.src = BASE + "tool/ui.js" + V;
        s.onload = function () { res(); }; s.onerror = function () { res(); };
        document.head.appendChild(s);
    });
    /* уникальный шаблон страницы: css после базовых → переопределяет их */
    cfgReady.then(function (cfg) {
        var p = root.getAttribute("data-page"), t = ((cfg && cfg.templates) || {})[p];
        if (t && t.css) link("nb-page", BASE + "tool/pages/" + t.css + V);
    });
    function noop() { }
    window.MK = {
        base: BASE, version: V,
        baseReady: Promise.all([cfgReady, domReady]).then(function () { return window.NB || {}; }),
        ready: Promise.all([cfgReady, domReady, uiReady]).then(function () { emit("cfg", window.NB || {}); return window.NB || {}; }),
        cfg: function () { return window.NB || {}; },
        on: on, emit: emit, esc: esc, each: each,
        emoji: emoji, emojiURL: emojiURL, emojiFile: emojiFile, icon: icon, glyphs: G, probe: probe,
        hydrate: noop, reveal: noop, externalLinks: noop, applyCfg: noop, toast: noop, count: noop,
        copy: function () { return Promise.resolve(false); },
        fmt: function (v) { return String(v); },
        setAcc: function (item, open) {
            if (!item) return;
            item.setAttribute("data-open", open ? "1" : "0");
            var h = item.querySelector("[data-acc-head]"), b = item.querySelector("[data-acc-body]");
            if (h) h.setAttribute("aria-expanded", open ? "true" : "false");
            if (b) b.hidden = !open;
        },
        reduced: function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; },
        setTheme: function (t) {
            root.setAttribute("data-theme", t === "light" ? "light" : "dark");
            try { localStorage.setItem("nb-theme", root.getAttribute("data-theme")); } catch (e) { }
            emit("theme", root.getAttribute("data-theme"));
        },
        abs: function (h) { if (/^(https?:|mailto:|#|data:)/i.test(h)) return h; return BASE + String(h).replace(/^\/+/, ""); }
    };
})();