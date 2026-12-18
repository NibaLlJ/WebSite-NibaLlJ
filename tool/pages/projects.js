/* tool/pages/projects.js — «Личные Проекты».
Цвет страницы читается из image/avatar.png: доминанта, второй контрастный тон и свет бликов
уходят в --prj-1/2/3 и --hue, от них красятся плитки, фон, шапка и футер. Аватар динамический —
поменяется файл, поменяется и палитра. Плиты строятся только из cfg.categories[projects].items.
Один rAF на боке-фон, остановка в скрытой вкладке, статичный кадр при reduced-motion. Звука нет. */
(function () {
    "use strict";
    if (window.PRJ_PAGE) return;
    window.PRJ_PAGE = true;
    var MK = window.MK || null;
    var root = document.documentElement;
    var reduced = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    var TAU = Math.PI * 2;
    var $ = function (id) { return document.getElementById(id); };
    var each = function (l, f) { Array.prototype.forEach.call(l || [], f); };
    var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    var BASE = (MK && MK.base) || "../";
    var low = (navigator.hardwareConcurrency || 4) <= 4 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    var P = {};
    var skyCv = $("prjSky"), avaImg = $("prjAva"), avaFb = $("prjAvaFb"), avaWrap = $("prjAvaWrap");
    var sky = null, running = false, raf = null, last = 0, acc = 0, hidden = false;
    var ready = MK && MK.ready ? MK.ready : Promise.resolve();

    function readPal() {
        var cs = getComputedStyle(root);
        function v(n, f) { var s = cs.getPropertyValue(n).trim(); return s || f; }
        P.a = v("--prj-1", "#C4453A"); P.b = v("--prj-2", "#2E6B4F"); P.c = v("--prj-3", "#E8B45A");
        P.text = v("--text", "#F2E9E4"); P.bg = v("--bg", "#0A0708");
        P.light = root.getAttribute("data-theme") === "light";
    }
    function rgb(h) {
        h = String(h).replace("#", "").trim();
        if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        var n = parseInt(h, 16);
        if (isNaN(n)) return [196, 69, 58];
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    function rgba(h, a) { var c = rgb(h); return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + clamp(a, 0, 1).toFixed(3) + ")"; }
    function hsl(h, s, l) { return "hsl(" + Math.round(((h % 360) + 360) % 360) + "," + s + "%," + l + "%)"; }
    function hueOf(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 0;
        if (d) {
            if (mx === r) h = ((g - b) / d) % 6;
            else if (mx === g) h = (b - r) / d + 2;
            else h = (r - g) / d + 4;
            h *= 60;
        }
        return (h + 360) % 360;
    }
    function emojiSrc(id) {
        var s = String(id == null ? "" : id).trim();
        if (!s) return "";
        if (!/\.(png|gif|webp)$/i.test(s)) s += ".png";
        return "https://cdn.discordapp.com/emojis/" + s + "?size=64";
    }

    /* ---------- выборка палитры из аватарки ---------- */
    function sampleAvatar(img) {
        var S = 32, c = document.createElement("canvas");
        c.width = c.height = S;
        var g = c.getContext("2d", { willReadFrequently: true });
        if (!g) return false;
        try { g.drawImage(img, 0, 0, S, S); } catch (e) { return false; }
        var d;
        try { d = g.getImageData(0, 0, S, S).data; } catch (e) { return false; }
        var buckets = [], i;
        for (i = 0; i < 12; i++) buckets.push({ w: 0, h: 0 });
        var hiN = 0, hiR = 0, hiG = 0, hiB = 0;
        for (i = 0; i < d.length; i += 4) {
            var r = d[i], gg = d[i + 1], b = d[i + 2];
            var mx = Math.max(r, gg, b) / 255, mn = Math.min(r, gg, b) / 255;
            var l = (mx + mn) / 2, dd = mx - mn;
            var s = dd === 0 ? 0 : dd / (1 - Math.abs(2 * l - 1) || 1);
            if (l > 0.78) { hiN++; hiR += r; hiG += gg; hiB += b; }
            if (s > 0.2 && l > 0.1 && l < 0.94) {
                var h = hueOf(r, gg, b);
                var bi = Math.floor(h / 30) % 12;
                buckets[bi].w += s;
                buckets[bi].h += h * s;
            }
        }
        var dom = 0;
        for (i = 1; i < 12; i++) if (buckets[i].w > buckets[dom].w) dom = i;
        if (!buckets[dom].w) return false;
        var domH = buckets[dom].h / buckets[dom].w;
        var sec = -1, secW = 0;
        for (i = 0; i < 12; i++) {
            var dist = Math.abs(i - dom); dist = Math.min(dist, 12 - dist);
            if (dist >= 3 && buckets[i].w > secW) { secW = buckets[i].w; sec = i; }
        }
        var secH = sec >= 0 && buckets[sec].w ? buckets[sec].h / buckets[sec].w : (domH + 150) % 360;
        root.style.setProperty("--prj-1", hsl(domH, 62, 55));
        root.style.setProperty("--prj-2", hsl(secH, 46, 46));
        root.style.setProperty("--prj-3", hiN ? "rgb(" + Math.round(hiR / hiN) + "," + Math.round(hiG / hiN) + "," + Math.round(hiB / hiN) + ")" : hsl(domH + 38, 70, 70));
        root.style.setProperty("--hue", String(Math.round(domH)));
        return true;
    }

    /* ---------- плиты только из cfg ---------- */
    function readItems() {
        var cfg = window.NB || window.MIMIK || {};
        var cats = Array.isArray(cfg.categories) ? cfg.categories : [];
        var cat = null, i;
        for (i = 0; i < cats.length; i++) if (String(cats[i].id) === "projects") { cat = cats[i]; break; }
        if (!cat) for (i = 0; i < cats.length; i++) if (/projects\/projects\.html$/i.test(String(cats[i].href || ""))) { cat = cats[i]; break; }
        var list = cat && Array.isArray(cat.items) ? cat.items : [];
        return list.filter(function (l) { return l && l.label; });
    }
    function buildTiles() {
        var host = $("prjTiles");
        if (!host) return;
        var items = readItems();
        var cnt = $("prjCount");
        if (cnt) cnt.textContent = String(items.length);
        if (!items.length) {
            host.innerHTML = '<div class="prj-empty reveal"><b>Записей нет</b><span>В списке категории пока ничего не значится.</span></div>';
            return;
        }
        var pcs = ["var(--prj-1)", "var(--prj-2)", "var(--prj-3)"];
        host.innerHTML = items.map(function (l, i) {
            var href = /^https?:/i.test(String(l.href || "")) ? l.href : BASE + String(l.href || "").replace(/^\/+/, "");
            var ico = l.icon ? '<span class="prj-ico"><img src="' + esc(emojiSrc(l.icon)) + '" alt="" loading="lazy" decoding="async"></span>' : "";
            return '<a class="prj-tile reveal" href="' + esc(href) + '" style="--pc:' + pcs[i % 3] + ";--d:" + (i * 70) + 'ms">' +
                '<span class="prj-top"><span class="prj-n">' + (i < 9 ? "0" : "") + (i + 1) + "</span>" + ico +
                '<b class="prj-name">' + esc(l.label) + "</b></span>" +
                (l.note ? '<span class="prj-note-t">' + esc(l.note) + "</span>" : "") +
                '<span class="prj-foot"><span class="prj-orb" aria-hidden="true"><i></i></span>' +
                '<span class="prj-go"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg></span></span>' +
                "</a>";
        }).join("");
    }

    /* ---------- боке-фон ---------- */
    function makeSky() {
        if (!skyCv) return null;
        var g = skyCv.getContext("2d");
        if (!g) return null;
        var o = { W: 0, H: 0, DPR: 1, dots: [], spr: [] };
        o.bake = function () {
            o.spr = [P.a, P.b, P.c, P.text].map(function (col) {
                var s = 48, c = document.createElement("canvas");
                c.width = c.height = s;
                var q = c.getContext("2d");
                var rg = q.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
                rg.addColorStop(0, rgba(col, .85)); rg.addColorStop(.3, rgba(col, .3)); rg.addColorStop(1, rgba(col, 0));
                q.fillStyle = rg; q.fillRect(0, 0, s, s);
                return c;
            });
        };
        o.size = function () {
            o.DPR = Math.min(window.devicePixelRatio || 1, low ? 1.25 : 1.6);
            o.W = window.innerWidth; o.H = window.innerHeight;
            skyCv.width = Math.round(o.W * o.DPR); skyCv.height = Math.round(o.H * o.DPR);
            skyCv.style.width = o.W + "px"; skyCv.style.height = o.H + "px";
            g.setTransform(o.DPR, 0, 0, o.DPR, 0, 0);
            o.dots.length = 0;
            var n = low ? 22 : 46;
            for (var i = 0; i < n; i++) {
                o.dots.push({
                    x: Math.random(), y: Math.random(), z: .3 + Math.random() * .7,
                    r: 1 + Math.pow(Math.random(), 2) * 5, ph: Math.random() * TAU, tw: .3 + Math.random() * 1.1,
                    vy: -.00002 - Math.random() * .00005, vx: (Math.random() - .5) * .00002,
                    s: (Math.random() * 4) | 0, a: .1 + Math.pow(Math.random(), 1.6) * .5
                });
            }
            o.bake();
        };
        o.draw = function (t, dt) {
            g.clearRect(0, 0, o.W, o.H);
            g.globalCompositeOperation = "lighter";
            var mul = P.light ? .3 : 1;
            for (var i = 0; i < o.dots.length; i++) {
                var d = o.dots[i];
                if (!reduced) {
                    d.y += d.vy * dt; d.x += d.vx * dt;
                    if (d.y < -.05) { d.y = 1.05; d.x = Math.random(); }
                    if (d.x < -.05) d.x = 1.05; else if (d.x > 1.05) d.x = -.05;
                }
                var tw = reduced ? .8 : .6 + Math.sin(t / 1300 * d.tw + d.ph) * .4;
                var sz = d.r * (1.4 + d.z * 2.4);
                g.globalAlpha = d.a * tw * mul;
                g.drawImage(o.spr[d.s], d.x * o.W - sz / 2, d.y * o.H - sz / 2, sz, sz);
            }
            g.globalAlpha = 1;
            g.globalCompositeOperation = "source-over";
        };
        o.size();
        return o;
    }

    /* ---------- цикл ---------- */
    function frame(now) {
        if (!running) { raf = null; return; }
        raf = requestAnimationFrame(frame);
        var dt = last ? Math.min(64, now - last) : 16;
        last = now;
        acc += dt;
        var step = low ? 1000 / 30 : 0;
        if (!step || acc >= step) { if (sky) sky.draw(now, step ? acc : dt); acc = 0; }
    }
    function kick() {
        if (reduced) { if (sky) sky.draw(performance.now(), 16); return; }
        if (running || hidden || !sky) return;
        running = true; last = 0; raf = requestAnimationFrame(frame);
    }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = null; last = 0; }
    function revealFallback() {
        var nodes = document.querySelectorAll(".reveal:not(.is-in)");
        if (!nodes.length) return;
        if (!("IntersectionObserver" in window) || reduced) { each(nodes, function (n) { n.classList.add("is-in"); }); return; }
        var io = new IntersectionObserver(function (es) {
            es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
        }, { threshold: .1, rootMargin: "0px 0px -40px 0px" });
        each(nodes, function (n) { io.observe(n); });
    }

    /* ---------- старт ---------- */
    ready.then(function () {
        readPal();
        buildTiles();
        if (MK && MK.reveal) MK.reveal(document); else revealFallback();
        sky = makeSky();
        /* аватар: палитра из картинки, лёгкий доворот за курсором */
        function onAva() {
            if (sampleAvatar(avaImg)) { readPal(); if (sky) sky.bake(); if (reduced && sky) sky.draw(performance.now(), 16); }
        }
        if (avaImg) {
            if (avaImg.complete && avaImg.naturalWidth) onAva();
            else {
                avaImg.addEventListener("load", onAva, { once: true });
                avaImg.addEventListener("error", function () {
                    avaImg.hidden = true;
                    if (avaFb) avaFb.hidden = false;
                }, { once: true });
            }
        }
        if (avaWrap && !reduced) {
            window.addEventListener("pointermove", function (e) {
                if (e.pointerType === "touch") return;
                var nx = (e.clientX / Math.max(1, window.innerWidth)) - .5;
                var ny = (e.clientY / Math.max(1, window.innerHeight)) - .5;
                avaWrap.style.setProperty("--tl", (nx * 3).toFixed(2) + "deg");
            }, { passive: true });
        }
        var rt = null;
        window.addEventListener("resize", function () {
            clearTimeout(rt);
            rt = setTimeout(function () { if (sky) sky.size(); if (reduced && sky) sky.draw(performance.now(), 16); else kick(); }, 150);
        });
        document.addEventListener("visibilitychange", function () {
            hidden = document.hidden;
            if (hidden) stop(); else kick();
        });
        window.addEventListener("pagehide", stop);
        new MutationObserver(function () {
            readPal();
            if (sky) sky.bake();
            if (reduced && sky) sky.draw(performance.now(), 16);
        }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
        if (reduced && sky) sky.draw(performance.now(), 16); else kick();
    });
})();