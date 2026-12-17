/* tool/header.js — шапка сайта NibaLlJ. Строка сразу после <body>, без defer.
Слева: аватар разработчика (fallback — монограмма). Категории из NB.categories — split-кнопки
с выпадающими списками (подкатегории добавляются одной строкой в cfg). Эмодзи кнопок — только из cfg.
Пересборка по событию cfg; слушатели снимаются через AbortController. Тема — только MK.setTheme. */
(function () {
    "use strict";
    if (window.NB_HEADER) return;
    window.NB_HEADER = true;
    var self = document.currentScript;
    if (!self) { var ls = document.getElementsByTagName("script"); for (var i = ls.length - 1; i >= 0; i--) { if (ls[i].src && /header\.js(\?|#|$)/.test(ls[i].src)) { self = ls[i]; break; } } }
    var BASE = window.NB_BASE || document.baseURI;
    try { if (!window.NB_BASE && self && self.src) BASE = new URL("..", self.src).href; } catch (e) { }
    if (BASE.charAt(BASE.length - 1) !== "/") BASE += "/";
    window.NB_BASE = BASE;
    var root = document.documentElement;
    var MK = window.MK;
    function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function emojiSrc(id) { var s = String(id == null ? "" : id).trim(); if (!s) return ""; if (/\.(png|gif|webp)$/i.test(s)) return "https://cdn.discordapp.com/emojis/" + s; return "https://cdn.discordapp.com/emojis/" + s + ".png?size=32"; }
    function emojiImg(id, s) { var u = emojiSrc(id); return u ? '<img src="' + esc(u) + '" alt="" width="' + s + '" height="' + s + '" decoding="async">' : ""; }
    var CARET = '<svg class="mkh-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    var ARROW = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    var DEF_NAV = [
        { label: "Главная", href: "index.html", icon: "1564620069646901248.png" },
        { label: "Обо мне", href: "about.html", icon: "1473972370241880084.png" }
    ];
    var DEF_DEV = { name: "NibaLlJ", role: "Основатель Проекта", avatar: "image/developer", letter: "N" };
    var H = {}, D = {}, NAV = [], CATS = [];
    function readData() {
        var m = window.NB || {};
        H = m.header || {};
        D = {}; Object.keys(DEF_DEV).forEach(function (k) { D[k] = DEF_DEV[k]; });
        var md = m.developer || {}, hd = H.developer || {};
        Object.keys(md).forEach(function (k) { if (md[k] != null) D[k] = md[k]; });
        Object.keys(hd).forEach(function (k) { if (hd[k] != null) D[k] = hd[k]; });
        NAV = (Array.isArray(H.nav) && H.nav.length) ? H.nav : DEF_NAV;
        CATS = Array.isArray(m.categories) ? m.categories : [];
    }
    function brand() { return H.brand || (window.NB && window.NB.brand) || "NibaLlJ"; }
    function brandSub() { return H.brandSub || (window.NB && window.NB.brandSub) || "Основатель Проекта"; }
    function norm(h) { return String(h || "").toLowerCase().replace(/^\/+/, "").replace(/\.html$/, ""); }
    function keyOf(href) {
        var h = norm(href);
        if (h === "" || h === "index") return "home";
        if (h === "about") return "about";
        if (h === "projects" || h.indexOf("projects/") === 0) return "projects";
        if (h === "worlds" || h.indexOf("worlds/") === 0) return "worlds";
        return null;
    }
    function currentRel() {
        var bp = "/"; try { bp = new URL(BASE).pathname; } catch (e) { }
        var p = location.pathname || "/";
        return (p.indexOf(bp) === 0 ? p.slice(bp.length) : p.replace(/^\/+/, "")).toLowerCase();
    }
    var CSS = [
        '.mkh{position:sticky;top:0;z-index:50;border-bottom:1px solid var(--line,rgba(120,220,170,.14));background:color-mix(in srgb,var(--bg,#050D09) 86%,transparent);backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);font-family:var(--body,"Manrope",system-ui,sans-serif);transition:box-shadow .35s ease,border-color .5s ease}',
        '.mkh::before{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:linear-gradient(90deg,transparent,var(--em,#34D399),var(--acid,#A3E635),var(--violet,#8B5CF6),transparent);background-size:220% 100%;animation:mkh-line 9s linear infinite;opacity:.8}',
        '@keyframes mkh-line{to{background-position:220% 0}}',
        '.mkh.mkh-scrolled{box-shadow:0 14px 34px rgba(0,0,0,.34)}',
        'html[data-theme="light"] .mkh.mkh-scrolled{box-shadow:0 12px 28px rgba(8,40,28,.12)}',
        '.mkh *,.mkh *::before,.mkh *::after{box-sizing:border-box}',
        '.mkh a{text-decoration:none;color:inherit}',
        '.mkh-in{width:100%;max-width:1380px;margin:0 auto;padding:12px 24px;min-height:76px;display:flex;align-items:center;gap:18px}',
        '.mkh-brand{display:flex;align-items:center;gap:12px;flex:none;white-space:nowrap}',
        '.mkh-mark{position:relative;overflow:hidden;width:44px;height:44px;border-radius:12px;flex:none;display:grid;place-items:center;background:linear-gradient(140deg,var(--em,#34D399),var(--violet,#8B5CF6));border:1px solid color-mix(in srgb,var(--em,#34D399) 55%,transparent);box-shadow:0 0 0 3px color-mix(in srgb,var(--em,#34D399) 12%,transparent),0 10px 26px color-mix(in srgb,var(--em,#34D399) 30%,transparent);transition:transform .45s var(--ease,ease)}',
        '.mkh-brand:hover .mkh-mark{transform:rotate(-6deg) scale(1.06)}',
        '.mkh-mark b{font-family:var(--mono,"JetBrains Mono",monospace);font-size:18px;font-weight:800;color:#04150C;transition:opacity .35s ease}',
        '.mkh-mark img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .4s ease}',
        '.mkh-mark.mkh-has-img img{opacity:1}',
        '.mkh-mark.mkh-has-img b{opacity:0}',
        '.mkh-brand b{font-family:var(--mono,"JetBrains Mono",monospace);font-size:16px;font-weight:800;display:block;line-height:1.15;color:var(--text,#E4F5EA);letter-spacing:-.02em}',
        '.mkh-brand i{font-style:normal;font-family:var(--mono,"JetBrains Mono",monospace);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted,#6F8F7E)}',
        '.mkh-brand i::before{content:"// ";color:var(--em,#34D399)}',
        '.mkh-navwrap{position:relative;flex:1 1 auto;min-width:0;display:flex;justify-content:flex-end}',
        '.mkh-nav{display:flex;align-items:center;gap:10px;min-width:0;max-width:100%;overflow-x:auto;overscroll-behavior-x:contain;padding:2px;scrollbar-width:thin;scrollbar-color:var(--em,#34D399) transparent}',
        '.mkh-nav::-webkit-scrollbar{height:4px}',
        '.mkh-nav::-webkit-scrollbar-track{background:color-mix(in srgb,var(--bg,#050D09) 55%,transparent);border-radius:99px}',
        '.mkh-nav::-webkit-scrollbar-thumb{border-radius:99px;background:linear-gradient(90deg,var(--em,#34D399),var(--violet,#8B5CF6))}',
        '.mkh-fade{position:absolute;top:0;bottom:0;width:34px;pointer-events:none;opacity:0;transition:opacity .25s ease;z-index:2}',
        '.mkh-fade.l{left:0;background:linear-gradient(90deg,color-mix(in srgb,var(--bg,#050D09) 92%,transparent),transparent)}',
        '.mkh-fade.r{right:0;background:linear-gradient(270deg,color-mix(in srgb,var(--bg,#050D09) 92%,transparent),transparent)}',
        '.mkh-navwrap[data-over="1"][data-start="0"] .mkh-fade.l{opacity:1}',
        '.mkh-navwrap[data-over="1"][data-end="0"] .mkh-fade.r{opacity:1}',
        '.mkh-g{display:flex;align-items:center;gap:3px;padding:5px;border-radius:10px;flex:none;background:var(--glass,rgba(140,255,190,.045));border:1px solid var(--line,rgba(120,220,170,.14))}',
        '.mkh-l{display:inline-flex;align-items:center;padding:9px 14px;border-radius:7px;font-family:var(--mono,"JetBrains Mono",monospace);font-size:12.5px;font-weight:700;color:var(--soft,#A8C7B4);white-space:nowrap;transition:color .28s ease,background-color .28s ease,transform .22s ease}',
        '.mkh-full,.mkh-short{display:inline-flex;align-items:center;gap:9px}',
        '.mkh-l img{width:17px;height:17px;object-fit:contain;flex:none}',
        '.mkh-l:hover{color:var(--text,#E4F5EA);background:var(--glass2,rgba(140,255,190,.09))}',
        '.mkh-l:active{transform:scale(.97)}',
        '.mkh-l:focus-visible{outline:2px solid var(--em,#34D399);outline-offset:3px}',
        '.mkh-l.mkh-on{background:var(--pill,linear-gradient(120deg,#059669,#7C3AED));color:#fff;box-shadow:0 8px 22px color-mix(in srgb,var(--em,#34D399) 30%,transparent)}',
        '.mkh-short{display:none}',
        '.mkh-split{display:flex;align-items:center;border-radius:7px;transition:background-color .28s ease,box-shadow .28s ease}',
        '.mkh-split .mkh-l{padding-right:5px}',
        '.mkh-cb{display:inline-grid;place-items:center;width:28px;height:34px;border:0;border-radius:7px;background:transparent;color:inherit;cursor:pointer;opacity:.75;transition:opacity .22s ease,background-color .22s ease}',
        '.mkh-cb:hover{opacity:1;background:var(--glass2,rgba(140,255,190,.09))}',
        '.mkh-cb:focus-visible{outline:2px solid var(--em,#34D399);outline-offset:2px}',
        '.mkh-caret{flex:none;opacity:.8;transition:transform .3s var(--ease,ease)}',
        '.mkh-cb[aria-expanded="true"] .mkh-caret{transform:rotate(180deg)}',
        '.mkh-split.mkh-on{background:var(--pill,linear-gradient(120deg,#059669,#7C3AED));box-shadow:0 8px 22px color-mix(in srgb,var(--em,#34D399) 30%,transparent)}',
        '.mkh-split.mkh-on .mkh-l,.mkh-split.mkh-on .mkh-cb{color:#fff;background:transparent;box-shadow:none}',
        '.mkh-split.mkh-on .mkh-l:hover,.mkh-split.mkh-on .mkh-cb:hover{background:rgba(255,255,255,.14)}',
        '.mkh-utils{display:flex;align-items:center;gap:10px;flex:none;margin-left:auto}',
        '.mkh-theme{width:44px;height:44px;flex:none;border-radius:10px;cursor:pointer;display:grid;place-items:center;position:relative;border:1px solid var(--line,rgba(120,220,170,.14));background:var(--glass,rgba(140,255,190,.045));color:var(--text,#E4F5EA);transition:transform .3s var(--ease,ease),border-color .3s ease,background-color .3s ease}',
        '.mkh-theme:hover{transform:translateY(-2px);border-color:var(--em,#34D399);background:var(--glass2,rgba(140,255,190,.09))}',
        '.mkh-theme:active{transform:scale(.94)}',
        '.mkh-theme:focus-visible{outline:2px solid var(--em,#34D399);outline-offset:3px}',
        '.mkh-theme svg{position:absolute;transition:opacity .35s ease,transform .5s var(--ease,ease)}',
        '.mkh-moon{opacity:0;transform:rotate(-90deg) scale(.4)}',
        'html[data-theme="light"] .mkh-moon{opacity:1;transform:none}',
        'html[data-theme="light"] .mkh-sun{opacity:0;transform:rotate(90deg) scale(.4)}',
        '.mkh-skip{position:absolute;left:12px;top:-64px;z-index:60;padding:10px 16px;border-radius:10px;font-size:13px;font-weight:700;background:var(--surface,#0C1D14);color:var(--text,#E4F5EA);border:1px solid var(--line2,rgba(120,220,170,.3));transition:top .25s ease}',
        '.mkh-skip:focus{top:12px}',
        '.mkh-pop{position:fixed;z-index:58;padding:9px;border-radius:12px;border:1px solid var(--line2,rgba(120,220,170,.3));background:color-mix(in srgb,var(--surface,#0C1D14) 96%,transparent);backdrop-filter:blur(16px) saturate(150%);-webkit-backdrop-filter:blur(16px) saturate(150%);box-shadow:0 26px 64px rgba(0,0,0,.5);opacity:0;transform:translateY(-8px) scale(.98);pointer-events:none;transition:opacity .2s ease,transform .28s var(--ease,ease);max-height:min(70vh,440px);overflow-y:auto;overscroll-behavior:contain;font-family:var(--body,"Manrope",system-ui,sans-serif);scrollbar-width:thin;scrollbar-color:var(--em,#34D399) transparent}',
        '.mkh-pop.on{opacity:1;transform:none;pointer-events:auto}',
        '.mkh-pop::-webkit-scrollbar{width:8px}',
        '.mkh-pop::-webkit-scrollbar-track{background:color-mix(in srgb,var(--bg,#050D09) 55%,transparent);border-radius:99px}',
        '.mkh-pop::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:99px;background:linear-gradient(180deg,var(--em,#34D399),var(--violet,#8B5CF6))}',
        '.mkh-pop-t{display:flex;align-items:center;gap:8px;padding:6px 10px 9px;font-family:var(--mono,"JetBrains Mono",monospace);font-size:9.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted,#6F8F7E)}',
        '.mkh-pop-t::before{content:"┌";color:var(--em,#34D399);font-size:12px}',
        '.mkh-pop-t img{width:14px;height:14px;object-fit:contain}',
        '.mkh-pop a{display:flex;align-items:flex-start;gap:11px;padding:10px 12px;border-radius:9px;color:var(--soft,#A8C7B4);transition:background-color .22s ease,color .22s ease,transform .22s ease}',
        '.mkh-pop a:hover{background:var(--glass2,rgba(140,255,190,.09));color:var(--text,#E4F5EA);transform:translateX(3px)}',
        '.mkh-pop a:focus-visible{outline:2px solid var(--em,#34D399);outline-offset:-2px}',
        '.mkh-pop a.mkh-on{background:color-mix(in srgb,var(--em,#34D399) 14%,transparent);color:var(--text,#E4F5EA)}',
        '.mkh-pop a img{width:17px;height:17px;object-fit:contain;flex:none;margin-top:2px}',
        '.mkh-pop a i{font-style:normal;display:block;font-size:13.5px;font-weight:700;line-height:1.3}',
        '.mkh-pop a span{display:block;font-size:11.5px;color:var(--muted,#6F8F7E);margin-top:2px;line-height:1.45}',
        '.mkh-pop a em{font-style:normal;margin-left:auto;align-self:center;color:var(--em,#34D399);opacity:0;transition:opacity .22s ease,transform .22s ease}',
        '.mkh-pop a:hover em{opacity:1;transform:translateX(3px)}',
        '@media (max-width:900px){.mkh-in{flex-wrap:wrap;gap:10px;min-height:64px;padding:12px 18px}.mkh-brand{order:1}.mkh-utils{order:2}.mkh-navwrap{order:3;flex:1 0 100%;width:100%;justify-content:flex-start}.mkh-nav{width:100%;justify-content:flex-start;-webkit-overflow-scrolling:touch}.mkh-full{display:none}.mkh-short{display:inline-flex}.mkh-l{padding:9px 12px;font-size:12px}.mkh-brand b{font-size:15px}.mkh-theme,.mkh-mark{width:42px;height:42px}}',
        '@media (prefers-reduced-motion:reduce){.mkh *,.mkh *::before,.mkh *::after,.mkh-pop,.mkh-pop *{animation-duration:.001ms!important;transition-duration:.01ms!important}}'
    ].join("\n");
    var menus = [], ctrl = null, builtRef;
    function makeMenu(opts) {
        var trigger = opts.trigger, panel = opts.panel, sig = ctrl.signal;
        var open = false, lockHover = false, tIn = null, tOut = null, raf = 0;
        function place() {
            if (!open) return;
            var r = trigger.getBoundingClientRect(), pw = panel.offsetWidth, ph = panel.offsetHeight;
            var left = opts.align === "right" ? r.right - pw : r.left;
            left = Math.max(10, Math.min(left, window.innerWidth - pw - 10));
            var top = r.bottom + 9;
            if (top + ph > window.innerHeight - 10 && r.top - ph - 9 > 10) top = r.top - ph - 9;
            top = Math.max(10, Math.min(top, window.innerHeight - ph - 10));
            panel.style.left = Math.round(left) + "px"; panel.style.top = Math.round(top) + "px";
        }
        function schedule() { if (!open || raf) return; raf = requestAnimationFrame(function () { raf = 0; place(); }); }
        function show(focusFirst) {
            clearTimeout(tOut); tOut = null;
            if (open) { if (focusFirst) first(); return; }
            menus.forEach(function (m) { if (m !== api) m.close(); });
            open = true; panel.classList.add("on"); trigger.setAttribute("aria-expanded", "true");
            place(); requestAnimationFrame(place);
            if (focusFirst) first();
        }
        function first() { var f = panel.querySelector("a[href]"); if (f) setTimeout(function () { f.focus(); }, 60); }
        function hide() {
            clearTimeout(tIn); tIn = null; clearTimeout(tOut); tOut = null;
            if (!open) return;
            open = false; panel.classList.remove("on"); trigger.setAttribute("aria-expanded", "false");
        }
        function toggle() { if (open) { hide(); lockHover = true; } else { lockHover = false; show(false); } }
        trigger.addEventListener("click", function (ev) { ev.preventDefault(); ev.stopPropagation(); toggle(); });
        trigger.addEventListener("keydown", function (ev) {
            if (ev.key === "ArrowDown") { ev.preventDefault(); lockHover = false; show(true); }
            else if (ev.key === "Escape" && open) { ev.preventDefault(); hide(); trigger.focus(); }
        });
        trigger.addEventListener("pointerenter", function (ev) {
            if (ev.pointerType === "touch" || lockHover) return;
            clearTimeout(tOut); tIn = setTimeout(function () { show(false); }, 90);
        });
        trigger.addEventListener("pointerleave", function () { clearTimeout(tIn); lockHover = false; tOut = setTimeout(hide, 240); });
        panel.addEventListener("pointerenter", function () { clearTimeout(tOut); });
        panel.addEventListener("pointerleave", function () { lockHover = false; tOut = setTimeout(hide, 220); });
        panel.addEventListener("keydown", function (ev) {
            var items = Array.prototype.slice.call(panel.querySelectorAll("a[href]"));
            var i = items.indexOf(document.activeElement);
            if (ev.key === "Escape") { ev.preventDefault(); hide(); trigger.focus(); }
            else if (ev.key === "ArrowDown" && items.length) { ev.preventDefault(); items[(i + 1 + items.length) % items.length].focus(); }
            else if (ev.key === "ArrowUp" && items.length) { ev.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
            else if (ev.key === "Home" && items.length) { ev.preventDefault(); items[0].focus(); }
            else if (ev.key === "End" && items.length) { ev.preventDefault(); items[items.length - 1].focus(); }
            else if (ev.key === "Tab") { setTimeout(function () { if (!panel.contains(document.activeElement) && document.activeElement !== trigger) hide(); }, 0); }
        });
        panel.addEventListener("click", function (ev) { if (ev.target.closest("a")) hide(); });
        window.addEventListener("scroll", schedule, { passive: true, signal: sig });
        window.addEventListener("resize", schedule, { signal: sig });
        var api = { show: show, close: hide, toggle: toggle, isOpen: function () { return open; }, trigger: trigger, panel: panel };
        menus.push(api);
        return api;
    }
    function teardown() {
        if (ctrl) ctrl.abort();
        menus.length = 0;
        var old = document.querySelector(".mkh"); if (old) old.remove();
        Array.prototype.forEach.call(document.querySelectorAll(".mkh-pop"), function (p) { p.remove(); });
    }
    function build() {
        readData();
        builtRef = window.NB || null;
        teardown();
        ctrl = new AbortController();
        var sig = ctrl.signal;
        if (!document.getElementById("mkh-style")) { var st = document.createElement("style"); st.id = "mkh-style"; st.textContent = CSS; document.head.appendChild(st); }
        var active = keyOf(currentRel()), rel = norm(currentRel());
        function linkHTML(l) {
            var k = keyOf(l.href), on = k && k === active;
            var full = (l.icon ? emojiImg(l.icon, 17) : "") + "<span>" + esc(l.label) + "</span>";
            var sh = (l.icon ? emojiImg(l.icon, 17) : "") + "<span>" + esc(l.short || l.label) + "</span>";
            return '<a class="mkh-l' + (on ? " mkh-on" : "") + '" href="' + esc(BASE + l.href) + '"' + (on ? ' aria-current="page"' : "") + '><span class="mkh-full">' + full + '</span><span class="mkh-short">' + sh + "</span></a>";
        }
        function catHTML(c) {
            var k = keyOf(c.href), on = k && k === active;
            var items = Array.isArray(c.items) ? c.items : [];
            if (!items.length) return '<div class="mkh-g">' + linkHTML(c) + "</div>";
            return '<div class="mkh-g"><div class="mkh-split' + (on ? " mkh-on" : "") + '" data-cat="' + esc(c.id) + '">' +
                linkHTML(c) +
                '<button class="mkh-cb" type="button" id="mkh-cb-' + esc(c.id) + '" aria-haspopup="true" aria-expanded="false" aria-controls="mkh-pop-' + esc(c.id) + '" aria-label="Подкатегории: ' + esc(c.label) + '">' + CARET + "</button>" +
                "</div></div>";
        }
        var header = document.createElement("header");
        header.className = "mkh"; header.setAttribute("role", "banner");
        header.innerHTML =
            '<a class="mkh-skip" href="#main">К содержимому</a>' +
            '<div class="mkh-in">' +
            '<a class="mkh-brand" href="' + esc(BASE + "index.html") + '">' +
            '<span class="mkh-mark" id="mkh-mark"><b>' + esc(D.letter || String(D.name || "N").charAt(0)) + '</b><img alt="Аватар ' + esc(D.name) + '" decoding="async"></span>' +
            "<span><b>" + esc(brand()) + "</b><i>" + esc(brandSub()) + "</i></span></a>" +
            '<div class="mkh-navwrap" id="mkh-navwrap" data-over="0" data-start="1" data-end="1">' +
            '<span class="mkh-fade l" aria-hidden="true"></span>' +
            '<nav class="mkh-nav" id="mkh-nav" aria-label="Основная навигация"><div class="mkh-g" role="group">' + NAV.map(linkHTML).join("") + "</div>" + CATS.map(catHTML).join("") + "</nav>" +
            '<span class="mkh-fade r" aria-hidden="true"></span></div>' +
            '<div class="mkh-utils">' +
            '<button class="mkh-theme" id="nb-theme-btn" type="button" aria-label="Переключить тему" title="Переключить тему">' +
            '<svg class="mkh-sun" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/></svg>' +
            '<svg class="mkh-moon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>' +
            "</button></div></div>";
        document.body.insertBefore(header, document.body.firstChild);
        var main = document.querySelector("main"); if (main && !main.id) main.id = "main";
        /* выпадающие списки категорий */
        CATS.forEach(function (c) {
            var items = Array.isArray(c.items) ? c.items : [];
            if (!items.length) return;
            var pop = document.createElement("div");
            pop.className = "mkh-pop"; pop.id = "mkh-pop-" + c.id;
            pop.setAttribute("role", "group"); pop.setAttribute("aria-label", c.label);
            pop.style.minWidth = "300px";
            pop.innerHTML = '<div class="mkh-pop-t">' + emojiImg(c.icon, 14) + esc(c.label) + " · разделы</div>" +
                items.map(function (l) {
                    var on = norm(l.href) === rel;
                    return '<a href="' + esc(BASE + l.href) + '"' + (on ? ' class="mkh-on" aria-current="page"' : "") + ">" +
                        (l.icon ? emojiImg(l.icon, 17) : '<span style="width:17px;flex:none"></span>') +
                        "<span><i>" + esc(l.label) + "</i>" + (l.note ? "<span>" + esc(l.note) + "</span>" : "") + "</span><em>" + ARROW + "</em></a>";
                }).join("");
            document.body.appendChild(pop);
            makeMenu({ trigger: header.querySelector("#mkh-cb-" + c.id), panel: pop });
        });
        document.addEventListener("pointerdown", function (ev) {
            menus.forEach(function (m) { if (m.isOpen() && !m.panel.contains(ev.target) && !m.trigger.contains(ev.target)) m.close(); });
        }, { passive: true, signal: sig });
        document.addEventListener("keydown", function (ev) {
            if (ev.key !== "Escape") return;
            menus.forEach(function (m) { if (m.isOpen()) { m.close(); m.trigger.focus(); } });
        }, { signal: sig });
        /* аватар разработчика слева */
        var probeFn = (MK && MK.probe) ? MK.probe : function () { return Promise.resolve(null); };
        probeFn(String(D.avatar || "image/developer")).then(function (src) {
            if (!src) return;
            var box = header.querySelector("#mkh-mark"), img = box && box.querySelector("img");
            if (img) img.src = src;
            if (box) box.classList.add("mkh-has-img");
            window.NB_AVATAR = src;
        });
        /* тема: единый путь */
        var btn = header.querySelector("#nb-theme-btn");
        function paintTheme() {
            var light = root.getAttribute("data-theme") === "light";
            btn.setAttribute("aria-label", light ? "Включить тёмную тему" : "Включить светлую тему");
            btn.title = light ? "Тёмная тема" : "Светлая тема";
        }
        paintTheme();
        if (MK && MK.on) MK.on("theme", paintTheme);
        btn.addEventListener("click", function () {
            var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
            if (MK && MK.setTheme) MK.setTheme(next);
            else { root.setAttribute("data-theme", next); try { localStorage.setItem("nb-theme", next); } catch (e) { } paintTheme(); }
        });
        /* высота шапки */
        function syncHeight() { root.style.setProperty("--header-h", (Math.round(header.getBoundingClientRect().height) || 76) + "px"); }
        syncHeight();
        window.addEventListener("resize", syncHeight, { signal: sig });
        window.addEventListener("load", syncHeight, { signal: sig });
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncHeight).catch(function () { });
        if (window.ResizeObserver) { try { new ResizeObserver(syncHeight).observe(header); } catch (e) { } }
        /* лента: фейды краёв */
        var wrap = header.querySelector("#mkh-navwrap"), scroller = header.querySelector("#mkh-nav");
        function edges() {
            wrap.setAttribute("data-over", scroller.scrollWidth - scroller.clientWidth > 2 ? "1" : "0");
            wrap.setAttribute("data-start", scroller.scrollLeft <= 2 ? "1" : "0");
            wrap.setAttribute("data-end", scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 2 ? "1" : "0");
        }
        edges();
        scroller.addEventListener("scroll", edges, { passive: true });
        window.addEventListener("resize", edges, { signal: sig });
        if (window.ResizeObserver) { try { new ResizeObserver(edges).observe(scroller); } catch (e) { } }
        /* тень при скролле */
        var ticking = false;
        function onScroll() {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(function () { ticking = false; header.classList.toggle("mkh-scrolled", (window.pageYOffset || root.scrollTop || 0) > 4); });
        }
        window.addEventListener("scroll", onScroll, { passive: true, signal: sig });
        onScroll();
        window.NB_HEADER_API = {
            base: BASE, element: header,
            closeAll: function () { menus.forEach(function (m) { m.close(); }); },
            setActive: function (key) {
                Array.prototype.forEach.call(header.querySelectorAll(".mkh-l"), function (a) {
                    var href = a.getAttribute("href") || "";
                    var r = href.indexOf(BASE) === 0 ? href.slice(BASE.length) : href;
                    var on = keyOf(r) === key;
                    a.classList.toggle("mkh-on", on);
                    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
                });
                Array.prototype.forEach.call(header.querySelectorAll(".mkh-split"), function (s) {
                    var c = null;
                    CATS.forEach(function (x) { if (x.id === s.getAttribute("data-cat")) c = x; });
                    s.classList.toggle("mkh-on", !!c && keyOf(c.href) === key);
                });
            }
        };
    }
    if (document.body) build(); else document.addEventListener("DOMContentLoaded", build, { once: true });
    if (MK && MK.on) MK.on("cfg", function (cfg) { if (cfg !== builtRef) build(); });
})();