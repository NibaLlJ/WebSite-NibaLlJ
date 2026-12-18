/* tool/pages/dreams.js — «Несбывшиеся Мечты».
Печать мёртвая: яркость → альфа, мягкое затухание только у самой кромки, никакого вращения.
Фон: редкие звёзды, которые искривляются чёрными дырами и гаснут навсегда.
Плиты строятся только из cfg.categories[dreams].items. Звука нет.
Один rAF на фон и видимые плиты, остановка вне вида и в скрытой вкладке. */
(function () {
    "use strict";
    if (window.DM_PAGE) return;
    window.DM_PAGE = true;
    var MK = window.MK || null;
    var root = document.documentElement;
    var reduced = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    var TAU = Math.PI * 2;
    var $ = function (id) { return document.getElementById(id); };
    var each = function (l, f) { Array.prototype.forEach.call(l || [], f); };
    var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
    function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    var BASE = (MK && MK.base) || "../";
    var low = (navigator.hardwareConcurrency || 4) <= 4 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    var P = {};
    var skyCv = $("dmSky"), sealCv = $("dmSeal"), sealImg = $("dmSealImg"), shadowEl = $("dmShadow");
    var sky = null, voids = [], sealSrc = null, items = [];
    var running = false, raf = null, last = 0, skyAcc = 0, hidden = false, prog = 0;
    var ptr = { x: .6, y: .3, tx: .6, ty: .3 };
    var ready = MK && MK.ready ? MK.ready : Promise.resolve();

    function readPal() {
        var cs = getComputedStyle(root);
        function v(n, f) { var s = cs.getPropertyValue(n).trim(); return s || f; }
        P.bone = v("--bone", "#DCD7CC"); P.ash = v("--ash", "#9C978C"); P.dust = v("--dust", "#6A665E");
        P.ember = v("--ember", "#C4451F"); P.void = v("--void", "#5B4B8A"); P.cold = v("--cold", "#4A6B8A");
        P.bg = v("--bg", "#000000"); P.light = root.getAttribute("data-theme") === "light";
    }
    function rgb(h) {
        h = String(h).replace("#", "").trim();
        if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        var n = parseInt(h, 16);
        if (isNaN(n)) return [220, 215, 204];
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    function rgba(h, a) { var c = rgb(h); return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + clamp(a, 0, 1).toFixed(3) + ")"; }
    function emojiSrc(id) {
        var s = String(id == null ? "" : id).trim();
        if (!s) return "";
        if (!/\.(png|gif|webp)$/i.test(s)) s += ".png";
        return "https://cdn.discordapp.com/emojis/" + s + "?size=64";
    }

    /* ---------- данные только из cfg ---------- */
    function readItems() {
        var cfg = window.NB || window.MIMIK || {};
        var cats = Array.isArray(cfg.categories) ? cfg.categories : [];
        var cat = null;
        for (var i = 0; i < cats.length; i++) {
            if (String(cats[i].id) === "dreams") { cat = cats[i]; break; }
        }
        if (!cat) {
            for (var j = 0; j < cats.length; j++) {
                if (/dreams\/dreams\.html$/i.test(String(cats[j].href || ""))) { cat = cats[j]; break; }
            }
        }
        var list = cat && Array.isArray(cat.items) ? cat.items : [];
        return list.filter(function (l) { return l && l.label; });
    }
    function flatSVG() {
        return '<svg class="dm-flat" viewBox="0 0 200 22" preserveAspectRatio="none" aria-hidden="true">' +
            '<path class="base" d="M0 15 H26 M70 15 H200"/>' +
            '<path class="blip" d="M26 15 L32 7 L38 15 L50 15 L56 3 L62 19 L68 15 L70 15"/>' +
            '<circle cx="197" cy="15" r="2"/></svg>';
    }
    function buildTiles() {
        var host = $("dmTiles");
        if (!host) return;
        items = readItems();
        var cnt = $("dmCount");
        if (cnt) cnt.textContent = String(items.length);
        if (!items.length) {
            host.innerHTML = '<div class="dm-empty reveal"><b>Записей нет</b><span>В списке категории пока ничего не значится.</span></div>';
            var n = $("dmNote"); if (n) n.hidden = true;
            return;
        }
        host.innerHTML = items.map(function (l, i) {
            var href = /^https?:/i.test(String(l.href || "")) ? l.href : BASE + String(l.href || "").replace(/^\/+/, "");
            var ico = l.icon ? '<span class="dm-ico"><img src="' + esc(emojiSrc(l.icon)) + '" alt="" loading="lazy" decoding="async"></span>' : "";
            return '<a class="dm-tile reveal" href="' + esc(href) + '" style="--d:' + (i * 70) + 'ms">' +
                '<span class="dm-go"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg></span>' +
                '<span class="dm-tile-body">' +
                '<span class="dm-top"><span class="dm-n">' + (i < 9 ? "0" : "") + (i + 1) + "</span>" + ico +
                '<b class="dm-name">' + esc(l.label) + "</b></span>" +
                (l.note ? '<span class="dm-note-t">' + esc(l.note) + "</span>" : "") +
                flatSVG() +
                "</span>" +
                '<span class="dm-void" aria-hidden="true"><canvas></canvas></span>' +
                "</a>";
        }).join("");
    }

    /* ---------- мёртвая печать ---------- */
    function drawDeadSeal(g, S) {
        var c = S / 2, R = S * .42;
        g.clearRect(0, 0, S, S);
        g.save();
        g.strokeStyle = rgba(P.bone, .82); g.lineWidth = S * .007; g.lineCap = "butt";
        [[R, 0], [R * .92, .5], [R * .76, 1.1]].forEach(function (o) {
            g.beginPath(); g.arc(c, c, o[0], o[1], o[1] + TAU * .87); g.stroke();
        });
        function star(step, r, alpha, gap) {
            g.strokeStyle = rgba(P.ash, alpha);
            var pts = [];
            for (var i = 0; i < 7; i++) {
                var a = -Math.PI / 2 + (i * step % 7) * TAU / 7;
                pts.push([c + Math.cos(a) * r, c + Math.sin(a) * r]);
            }
            for (var k = 0; k < 7; k++) {
                if (k === gap) continue;
                g.beginPath(); g.moveTo(pts[k][0], pts[k][1]); g.lineTo(pts[(k + 1) % 7][0], pts[(k + 1) % 7][1]); g.stroke();
            }
        }
        star(3, R * .76, .8, 4);
        star(2, R * .58, .42, 2);
        g.strokeStyle = rgba(P.ash, .7);
        g.beginPath(); g.arc(c, c, R * .2, .3, .3 + TAU * .92); g.stroke();
        g.lineWidth = S * .005;
        for (var k = 0; k < 9; k++) {
            var a2 = -Math.PI / 2 + k * TAU / 9 + .12;
            var len = R * (k % 3 === 0 ? 1.22 : .96);
            g.strokeStyle = rgba(P.dust, k % 4 === 0 ? .35 : .62);
            g.beginPath();
            g.moveTo(c + Math.cos(a2) * R * .93, c + Math.sin(a2) * R * .93);
            g.lineTo(c + Math.cos(a2) * len, c + Math.sin(a2) * len);
            g.stroke();
        }
        g.restore();
    }
    function paintSeal() {
        if (!sealCv || sealCv.hidden) return;
        var box = sealCv.parentNode;
        var size = Math.max(120, Math.round(box.getBoundingClientRect().width));
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var px = Math.max(2, Math.round(size * dpr));
        sealCv.width = px; sealCv.height = px;
        var g = sealCv.getContext("2d");
        if (!g) return;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, px, px);
        if (sealSrc) g.drawImage(sealSrc, 0, 0, px, px);
        else drawDeadSeal(g, px);
    }
    function useImgFallback() {
        if (sealCv) sealCv.hidden = true;
        if (sealImg) sealImg.hidden = false;
    }
    function buildSeal() {
        var img = new Image();
        img.decoding = "async";
        img.onload = function () {
            var S = Math.min(900, Math.max(img.naturalWidth, img.naturalHeight) || 900);
            var off = document.createElement("canvas");
            off.width = off.height = S;
            var g = off.getContext("2d", { willReadFrequently: true });
            if (!g) { useImgFallback(); return; }
            var sc = S / Math.max(img.naturalWidth, img.naturalHeight);
            var w = img.naturalWidth * sc, h = img.naturalHeight * sc;
            g.drawImage(img, (S - w) / 2, (S - h) / 2, w, h);
            var data;
            try { data = g.getImageData(0, 0, S, S); } catch (e) { useImgFallback(); return; }
            var d = data.data, c = S / 2;
            for (var y = 0; y < S; y++) {
                var dy = (y - c) / c;
                for (var x = 0; x < S; x++) {
                    var i = (y * S + x) * 4;
                    var mx = Math.max(d[i], d[i + 1], d[i + 2]) / 255;
                    var a = Math.pow(clamp((mx - .03) / .97, 0, 1), .82);
                    var dx = (x - c) / c;
                    a *= 1 - smooth(.95, 1.02, Math.sqrt(dx * dx + dy * dy));
                    d[i + 3] = Math.round(255 * a);
                }
            }
            g.putImageData(data, 0, 0);
            sealSrc = off;
            if (sealImg) sealImg.hidden = true;
            sealCv.hidden = false;
            paintSeal();
        };
        img.onerror = function () {
            sealSrc = null;
            if (sealImg) sealImg.hidden = true;
            if (sealCv) sealCv.hidden = false;
            paintSeal();
        };
        img.src = BASE + "image/astarot_death.png";
    }

    /* ---------- фон: звёзды и чёрные дыры ---------- */
    function makeSky() {
        if (!skyCv) return null;
        var g = skyCv.getContext("2d");
        if (!g) return null;
        var o = { W: 0, H: 0, DPR: 1, stars: [], holes: [] };
        o.size = function () {
            o.DPR = Math.min(window.devicePixelRatio || 1, low ? 1.25 : 1.6);
            o.W = window.innerWidth; o.H = window.innerHeight;
            skyCv.width = Math.round(o.W * o.DPR); skyCv.height = Math.round(o.H * o.DPR);
            skyCv.style.width = o.W + "px"; skyCv.style.height = o.H + "px";
            g.setTransform(o.DPR, 0, 0, o.DPR, 0, 0);
            o.stars.length = 0; o.holes.length = 0;
            var n = low ? 46 : 92, i;
            for (i = 0; i < n; i++) {
                o.stars.push({
                    x: Math.random() * o.W, y: Math.random() * o.H,
                    vx: (Math.random() - .5) * .006, vy: (Math.random() - .5) * .006,
                    r: .4 + Math.pow(Math.random(), 2.2) * 1.7,
                    a: .18 + Math.pow(Math.random(), 1.7) * .5,
                    c: i % 8 === 0 ? P.cold : P.bone,
                    fade: 1, dead: false, dieAt: .1 + Math.random() * .95
                });
            }
            var hn = low ? 2 : 3;
            for (i = 0; i < hn; i++) {
                o.holes.push({
                    x: (.18 + Math.random() * .64) * o.W, y: (.16 + Math.random() * .68) * o.H,
                    r: 16 + Math.random() * 22,
                    vx: (Math.random() - .5) * .0016, vy: (Math.random() - .5) * .0016,
                    ph: Math.random() * TAU
                });
            }
        };
        o.step = function (dt) {
            var i, j;
            for (i = 0; i < o.holes.length; i++) {
                var h = o.holes[i];
                h.x += h.vx * dt; h.y += h.vy * dt;
                if (h.x < o.W * .08 || h.x > o.W * .92) h.vx *= -1;
                if (h.y < o.H * .08 || h.y > o.H * .92) h.vy *= -1;
            }
            for (i = 0; i < o.stars.length; i++) {
                var s = o.stars[i];
                if (s.dead) continue;
                for (j = 0; j < o.holes.length; j++) {
                    var ho = o.holes[j], dx = ho.x - s.x, dy = ho.y - s.y;
                    var d2 = dx * dx + dy * dy, d = Math.sqrt(d2) || 1;
                    if (d < ho.r * .52) { s.dead = true; break; }
                    if (d < ho.r * 9) {
                        var acc = 2.2 / Math.max(420, d2);
                        s.vx += (dx / d) * acc * dt; s.vy += (dy / d) * acc * dt;
                    }
                }
                if (s.dead) continue;
                s.vx *= .9994; s.vy *= .9994;
                s.x += s.vx * dt; s.y += s.vy * dt;
                if (s.x < -12) s.x = o.W + 12; else if (s.x > o.W + 12) s.x = -12;
                if (s.y < -12) s.y = o.H + 12; else if (s.y > o.H + 12) s.y = -12;
                if (prog > s.dieAt) { s.fade -= dt / 2200; if (s.fade <= 0) s.dead = true; }
            }
        };
        o.draw = function (t) {
            g.clearRect(0, 0, o.W, o.H);
            var i;
            g.globalCompositeOperation = "lighter";
            for (i = 0; i < o.stars.length; i++) {
                var s = o.stars[i];
                if (s.dead || s.fade <= 0) continue;
                var a = s.a * s.fade * (P.light ? .3 : 1);
                var gr = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 4.5);
                gr.addColorStop(0, rgba(s.c, a)); gr.addColorStop(.3, rgba(s.c, a * .2)); gr.addColorStop(1, rgba(s.c, 0));
                g.fillStyle = gr; g.beginPath(); g.arc(s.x, s.y, s.r * 4.5, 0, TAU); g.fill();
                g.fillStyle = rgba(s.c, a * .85); g.beginPath(); g.arc(s.x, s.y, s.r * .5, 0, TAU); g.fill();
            }
            g.globalCompositeOperation = "source-over";
            for (i = 0; i < o.holes.length; i++) {
                var h = o.holes[i];
                var rim = g.createRadialGradient(h.x, h.y, h.r * .9, h.x, h.y, h.r * 2.1);
                rim.addColorStop(0, rgba(P.bone, 0));
                rim.addColorStop(.22, rgba(P.bone, P.light ? .1 : .16));
                rim.addColorStop(.42, rgba(P.void, P.light ? .12 : .2));
                rim.addColorStop(1, rgba(P.void, 0));
                g.fillStyle = rim; g.beginPath(); g.arc(h.x, h.y, h.r * 2.1, 0, TAU); g.fill();
                g.strokeStyle = rgba(P.bone, P.light ? .16 : .26); g.lineWidth = 1;
                g.beginPath(); g.arc(h.x, h.y, h.r * 1.16, Math.PI * 1.06, Math.PI * 1.94); g.stroke();
                g.fillStyle = P.light ? rgba(P.bg, .9) : "#000";
                g.beginPath(); g.arc(h.x, h.y, h.r, 0, TAU); g.fill();
            }
        };
        o.size();
        return o;
    }

    /* ---------- дыра внутри плиты ---------- */
    function makeVoid(cv) {
        var g = cv.getContext("2d");
        if (!g) return null;
        var o = { cv: cv, W: 0, H: 0, DPR: 1, deb: [], active: false };
        o.size = function () {
            var r = cv.parentNode.getBoundingClientRect();
            o.DPR = Math.min(window.devicePixelRatio || 1, 1.6);
            o.W = Math.max(2, Math.round(r.width)); o.H = Math.max(2, Math.round(r.height));
            cv.width = Math.round(o.W * o.DPR); cv.height = Math.round(o.H * o.DPR);
            cv.style.width = o.W + "px"; cv.style.height = o.H + "px";
            g.setTransform(o.DPR, 0, 0, o.DPR, 0, 0);
            o.deb.length = 0;
            var n = low ? 9 : 16;
            for (var i = 0; i < n; i++) {
                o.deb.push({ a: Math.random() * TAU, r: .45 + Math.random() * .55, sp: .00016 + Math.random() * .00028, w: .5 + Math.random() * 1.1 });
            }
        };
        o.draw = function (dt) {
            var cx = o.W / 2, cy = o.H / 2, R = Math.min(o.W, o.H) * .19;
            g.clearRect(0, 0, o.W, o.H);
            var halo = g.createRadialGradient(cx, cy, R * .9, cx, cy, R * 3.1);
            halo.addColorStop(0, rgba(P.void, P.light ? .1 : .18));
            halo.addColorStop(.45, rgba(P.ember, P.light ? .05 : .07));
            halo.addColorStop(1, rgba(P.void, 0));
            g.fillStyle = halo; g.beginPath(); g.arc(cx, cy, R * 3.1, 0, TAU); g.fill();
            g.globalCompositeOperation = "lighter";
            for (var i = 0; i < o.deb.length; i++) {
                var d = o.deb[i];
                if (!reduced) {
                    d.a += d.sp * dt * (1.4 - d.r);
                    d.r -= d.sp * dt * .09;
                    if (d.r < .16) { d.r = .95 + Math.random() * .12; d.a = Math.random() * TAU; }
                }
                var rr = R * (1.1 + d.r * 2.1);
                var x = cx + Math.cos(d.a) * rr, y = cy + Math.sin(d.a) * rr * .82;
                var x2 = cx + Math.cos(d.a - .16) * rr * 1.04, y2 = cy + Math.sin(d.a - .16) * rr * .82 * .98;
                g.strokeStyle = rgba(d.r < .4 ? P.ember : P.dust, (P.light ? .18 : .34) * (1 - d.r * .5));
                g.lineWidth = d.w;
                g.beginPath(); g.moveTo(x2, y2); g.lineTo(x, y); g.stroke();
            }
            g.globalCompositeOperation = "source-over";
            g.strokeStyle = rgba(P.bone, P.light ? .18 : .3); g.lineWidth = 1;
            g.beginPath(); g.arc(cx, cy, R * 1.18, Math.PI * 1.04, Math.PI * 1.96); g.stroke();
            var core = g.createRadialGradient(cx, cy, R * .5, cx, cy, R * 1.1);
            core.addColorStop(0, P.light ? rgba(P.bg, 1) : "#000");
            core.addColorStop(.86, P.light ? rgba(P.bg, .96) : "rgba(0,0,0,.96)");
            core.addColorStop(1, "rgba(0,0,0,0)");
            g.fillStyle = core; g.beginPath(); g.arc(cx, cy, R * 1.1, 0, TAU); g.fill();
            g.fillStyle = P.light ? rgba(P.bg, .92) : "#000";
            g.beginPath(); g.arc(cx, cy, R * .94, 0, TAU); g.fill();
        };
        o.size();
        return o;
    }
    function buildVoids() {
        voids.length = 0;
        each(document.querySelectorAll(".dm-void canvas"), function (cv) {
            var v = makeVoid(cv);
            if (!v) return;
            voids.push(v);
            if ("IntersectionObserver" in window) {
                new IntersectionObserver(function (es) {
                    v.active = es[0].isIntersecting;
                    if (v.active) { if (reduced) v.draw(16); else kick(); }
                }, { threshold: 0 }).observe(cv.parentNode);
            } else v.active = true;
        });
    }

    /* ---------- цикл ---------- */
    function anyVoid() { for (var i = 0; i < voids.length; i++) if (voids[i].active) return true; return false; }
    function frame(now) {
        if (!running) { raf = null; return; }
        raf = requestAnimationFrame(frame);
        var dt = last ? Math.min(64, now - last) : 16;
        last = now;
        ptr.x += (ptr.tx - ptr.x) * .07; ptr.y += (ptr.ty - ptr.y) * .07;
        if (shadowEl) {
            shadowEl.style.setProperty("--sx", (ptr.x * 100).toFixed(1) + "%");
            shadowEl.style.setProperty("--sy", (ptr.y * 100).toFixed(1) + "%");
        }
        if (sky) {
            skyAcc += dt;
            var step = low ? 1000 / 30 : 0;
            if (!step || skyAcc >= step) {
                var d = step ? skyAcc : dt;
                sky.step(d); sky.draw(now); skyAcc = 0;
            }
        }
        for (var i = 0; i < voids.length; i++) if (voids[i].active) voids[i].draw(dt);
    }
    function kick() {
        if (reduced) { staticFrame(); return; }
        if (running || hidden) return;
        running = true; last = 0; raf = requestAnimationFrame(frame);
    }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = null; last = 0; }
    function staticFrame() {
        if (sky) sky.draw(performance.now());
        for (var i = 0; i < voids.length; i++) if (voids[i].active) voids[i].draw(16);
    }
    function revealFallback() {
        var nodes = document.querySelectorAll(".reveal:not(.is-in)");
        if (!nodes.length) return;
        if (!("IntersectionObserver" in window) || reduced) { each(nodes, function (n) { n.classList.add("is-in"); }); return; }
        var io = new IntersectionObserver(function (es) {
            es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
        }, { threshold: .1, rootMargin: "0px 0px -40px 0px" });
        each(nodes, function (n) { io.observe(n); });
    }
    function hueShift() {
        var secs = document.querySelectorAll("[data-hue]");
        if (!secs.length || !("IntersectionObserver" in window)) return;
        var io = new IntersectionObserver(function (es) {
            es.forEach(function (e) { if (e.isIntersecting) root.style.setProperty("--hue", e.target.getAttribute("data-hue")); });
        }, { rootMargin: "-45% 0px -45% 0px" });
        each(secs, function (s) { io.observe(s); });
    }

    /* ---------- старт ---------- */
    ready.then(function () {
        readPal();
        buildTiles();
        if (MK && MK.reveal) MK.reveal(document); else revealFallback();
        hueShift();
        buildSeal();
        sky = makeSky();
        buildVoids();
        var stick = false;
        window.addEventListener("scroll", function () {
            if (stick) return;
            stick = true;
            requestAnimationFrame(function () {
                stick = false;
                var h = document.documentElement.scrollHeight - window.innerHeight;
                prog = h > 0 ? clamp(window.scrollY / h, 0, 1) : 0;
                if (!running) kick();
            });
        }, { passive: true });
        if (!reduced) {
            window.addEventListener("pointermove", function (e) {
                if (e.pointerType === "touch") return;
                ptr.tx = e.clientX / Math.max(1, window.innerWidth);
                ptr.ty = e.clientY / Math.max(1, window.innerHeight);
            }, { passive: true });
        }
        var rt = null;
        window.addEventListener("resize", function () {
            clearTimeout(rt);
            rt = setTimeout(function () {
                if (sky) sky.size();
                for (var i = 0; i < voids.length; i++) voids[i].size();
                paintSeal();
                if (reduced) staticFrame(); else kick();
            }, 150);
        });
        document.addEventListener("visibilitychange", function () {
            hidden = document.hidden;
            if (hidden) stop(); else kick();
        });
        window.addEventListener("pagehide", stop);
        new MutationObserver(function () {
            readPal();
            paintSeal();
            if (reduced) staticFrame();
        }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
        if (reduced) staticFrame(); else kick();
    });
})();