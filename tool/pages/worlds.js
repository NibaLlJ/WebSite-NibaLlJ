/* tool/pages/worlds.js — «Ролевые Проекты».
Печать на пределе: яркость → альфа с запечённой переэкспозицией, вращение 170s (быстрее, чем 210s на about).
Фон: синее звёздное поле и быстрые плазменные полосы; курсор оставляет свет, а не тень.
Плиты строятся только из cfg.categories[worlds].items, у каждой — живая звезда.
Один rAF на фон и видимые плиты, остановка вне вида и в скрытой вкладке. */
(function () {
    "use strict";
    if (window.WR_PAGE) return;
    window.WR_PAGE = true;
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
    var skyCv = $("wrSky"), sealCv = $("wrSeal"), sealImg = $("wrSealImg"), lightEl = $("wrLight");
    var sky = null, stars = [], sealSrc = null, items = [];
    var running = false, raf = null, last = 0, skyAcc = 0, hidden = false;
    var ptr = { x: .7, y: .28, tx: .7, ty: .28 };
    var ready = MK && MK.ready ? MK.ready : Promise.resolve();

    function readPal() {
        var cs = getComputedStyle(root);
        function v(n, f) { var s = cs.getPropertyValue(n).trim(); return s || f; }
        P.blaze = v("--blaze", "#BFE0FF"); P.beam = v("--beam", "#4DA3FF"); P.plasma = v("--plasma", "#2F7BFF");
        P.cyan = v("--cyan", "#35D0FF"); P.violet = v("--violet2", "#7C5CFF"); P.bg = v("--bg", "#030A18");
        P.light = root.getAttribute("data-theme") === "light";
    }
    function rgb(h) {
        h = String(h).replace("#", "").trim();
        if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        var n = parseInt(h, 16);
        if (isNaN(n)) return [191, 224, 255];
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
        var cat = null, i;
        for (i = 0; i < cats.length; i++) if (String(cats[i].id) === "worlds") { cat = cats[i]; break; }
        if (!cat) for (i = 0; i < cats.length; i++) if (/worlds\/worlds\.html$/i.test(String(cats[i].href || ""))) { cat = cats[i]; break; }
        var list = cat && Array.isArray(cat.items) ? cat.items : [];
        return list.filter(function (l) { return l && l.label; });
    }
    function waveSVG() {
        return '<svg class="wr-wave" viewBox="0 0 200 22" preserveAspectRatio="none" aria-hidden="true">' +
            '<path class="live" d="M0 12 Q6 4 12 12 T24 12 T36 12 T48 12 T60 12 T72 12 T84 12 T96 12 T108 12 T120 12 T132 12 T144 12 T156 12 T168 12 T180 12 T192 12 L200 12"/>' +
            '<path class="hot" d="M60 12 Q66 2 72 12 T84 12"/></svg>';
    }
    function buildTiles() {
        var host = $("wrTiles");
        if (!host) return;
        items = readItems();
        var cnt = $("wrCount");
        if (cnt) cnt.textContent = String(items.length);
        if (!items.length) {
            host.innerHTML = '<div class="wr-empty reveal"><b>Записей нет</b><span>В списке категории пока ничего не значится.</span></div>';
            var n = $("wrNote"); if (n) n.hidden = true;
            return;
        }
        host.innerHTML = items.map(function (l, i) {
            var href = /^https?:/i.test(String(l.href || "")) ? l.href : BASE + String(l.href || "").replace(/^\/+/, "");
            var ico = l.icon ? '<span class="wr-ico"><img src="' + esc(emojiSrc(l.icon)) + '" alt="" loading="lazy" decoding="async"></span>' : "";
            return '<a class="wr-tile reveal" href="' + esc(href) + '" style="--d:' + (i * 70) + 'ms">' +
                '<span class="wr-go"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg></span>' +
                '<span class="wr-tile-body">' +
                '<span class="wr-top"><span class="wr-n">' + (i < 9 ? "0" : "") + (i + 1) + "</span>" + ico +
                '<b class="wr-name">' + esc(l.label) + "</b></span>" +
                (l.note ? '<span class="wr-note-t">' + esc(l.note) + "</span>" : "") +
                waveSVG() +
                "</span>" +
                '<span class="wr-star" aria-hidden="true"><canvas></canvas></span>' +
                "</a>";
        }).join("");
    }

    /* ---------- раскалённая печать ---------- */
    function drawLimitSeal(g, S) {
        var c = S / 2, R = S * .42;
        g.clearRect(0, 0, S, S);
        g.save();
        g.shadowColor = rgba(P.beam, .9); g.shadowBlur = S * .05;
        g.strokeStyle = rgba(P.blaze, .95); g.lineWidth = S * .008;
        [R, R * .93, R * .78].forEach(function (r) { g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); });
        function star(step, r, alpha) {
            g.strokeStyle = rgba(P.blaze, alpha); g.beginPath();
            for (var i = 0; i <= 7; i++) {
                var a = -Math.PI / 2 + (i * step % 7) * TAU / 7;
                var x = c + Math.cos(a) * r, y = c + Math.sin(a) * r;
                i ? g.lineTo(x, y) : g.moveTo(x, y);
            }
            g.closePath(); g.stroke();
        }
        star(3, R * .78, .95); star(2, R * .6, .55);
        g.strokeStyle = rgba(P.cyan, .9);
        g.beginPath(); g.arc(c, c, R * .2, 0, TAU); g.stroke();
        g.beginPath(); g.arc(c, c, R * .14, 0, TAU); g.stroke();
        g.fillStyle = "#fff"; g.beginPath(); g.arc(c, c, R * .07, 0, TAU); g.fill();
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
        else drawLimitSeal(g, px);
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
                    /* переэкспозиция запекается прямо в пиксели: ослепительно без рантайм-фильтров */
                    var boost = 1.28;
                    d[i] = Math.min(255, d[i] * boost);
                    d[i + 1] = Math.min(255, d[i + 1] * boost);
                    d[i + 2] = Math.min(255, d[i + 2] * boost);
                    var a = Math.pow(clamp((mx - .03) / .97, 0, 1), .75);
                    var dx = (x - c) / c;
                    a *= 1 - smooth(.96, 1.03, Math.sqrt(dx * dx + dy * dy));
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
        img.src = BASE + "image/astarot_limit.png";
    }

    /* ---------- фон: звёзды и плазма ---------- */
    function makeSky() {
        if (!skyCv) return null;
        var g = skyCv.getContext("2d");
        if (!g) return null;
        var o = { W: 0, H: 0, DPR: 1, st: [], streaks: [], neb: null };
        o.bake = function () {
            var w = Math.max(2, Math.round(o.W * .6)), h = Math.max(2, Math.round(o.H * .6));
            var c = document.createElement("canvas"); c.width = w; c.height = h;
            var q = c.getContext("2d");
            q.globalCompositeOperation = "lighter";
            var blobs = [[.26, .3, .55, P.plasma, .14], [.78, .6, .5, P.violet, .1], [.5, .88, .45, P.cyan, .07]];
            for (var i = 0; i < blobs.length; i++) {
                var b = blobs[i], r = Math.max(w, h) * b[2];
                var rg = q.createRadialGradient(w * b[0], h * b[1], 0, w * b[0], h * b[1], r);
                rg.addColorStop(0, rgba(b[3], b[4])); rg.addColorStop(.55, rgba(b[3], b[4] * .35)); rg.addColorStop(1, rgba(b[3], 0));
                q.fillStyle = rg; q.fillRect(0, 0, w, h);
            }
            o.neb = c;
        };
        o.size = function () {
            o.DPR = Math.min(window.devicePixelRatio || 1, low ? 1.25 : 1.6);
            o.W = window.innerWidth; o.H = window.innerHeight;
            skyCv.width = Math.round(o.W * o.DPR); skyCv.height = Math.round(o.H * o.DPR);
            skyCv.style.width = o.W + "px"; skyCv.style.height = o.H + "px";
            g.setTransform(o.DPR, 0, 0, o.DPR, 0, 0);
            o.st.length = 0; o.streaks.length = 0;
            var n = low ? 70 : 130, i;
            for (i = 0; i < n; i++) {
                o.st.push({
                    x: Math.random(), y: Math.random(), z: .3 + Math.random() * .7,
                    r: .5 + Math.pow(Math.random(), 2.4) * 2.1, ph: Math.random() * TAU, tw: .5 + Math.random() * 1.6,
                    c: i % 9 === 0 ? P.cyan : (i % 13 === 0 ? P.violet : P.blaze), a: .3 + Math.pow(Math.random(), 1.6) * .6
                });
            }
            var sn = low ? 10 : 22;
            for (i = 0; i < sn; i++) {
                o.streaks.push({
                    x: Math.random(), y: Math.random(), v: .0006 + Math.random() * .0014,
                    len: .05 + Math.random() * .12, a: .1 + Math.random() * .3, ang: -.32
                });
            }
            o.bake();
        };
        o.draw = function (t, dt) {
            g.clearRect(0, 0, o.W, o.H);
            if (o.neb) {
                g.globalAlpha = P.light ? .3 : .8;
                g.drawImage(o.neb, 0, 0, o.W, o.H);
                g.globalAlpha = 1;
            }
            g.globalCompositeOperation = "lighter";
            var i;
            for (i = 0; i < o.streaks.length; i++) {
                var s = o.streaks[i];
                if (!reduced) { s.x += Math.cos(s.ang) * s.v * dt; s.y += Math.sin(s.ang) * s.v * dt; if (s.x > 1.2) { s.x = -.2; s.y = Math.random(); } if (s.y > 1.2 || s.y < -.2) s.y = Math.random(); }
                var x0 = s.x * o.W, y0 = s.y * o.H;
                var x1 = x0 - Math.cos(s.ang) * s.len * o.W, y1 = y0 - Math.sin(s.ang) * s.len * o.W;
                var lg = g.createLinearGradient(x1, y1, x0, y0);
                lg.addColorStop(0, rgba(P.plasma, 0)); lg.addColorStop(1, rgba(P.beam, s.a * (P.light ? .4 : 1)));
                g.strokeStyle = lg; g.lineWidth = 1;
                g.beginPath(); g.moveTo(x1, y1); g.lineTo(x0, y0); g.stroke();
            }
            for (i = 0; i < o.st.length; i++) {
                var q = o.st[i];
                var x = q.x * o.W, y = q.y * o.H;
                var tw = reduced ? .85 : .78 + Math.sin(t / 900 * q.tw + q.ph) * .22;
                var a = q.a * tw * (P.light ? .35 : 1);
                var rr = q.r * (.7 + q.z);
                var gr = g.createRadialGradient(x, y, 0, x, y, rr * 4);
                gr.addColorStop(0, rgba(q.c, a)); gr.addColorStop(.28, rgba(q.c, a * .22)); gr.addColorStop(1, rgba(q.c, 0));
                g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr * 4, 0, TAU); g.fill();
                g.fillStyle = rgba(q.c, a * .9); g.beginPath(); g.arc(x, y, rr * .5, 0, TAU); g.fill();
            }
            g.globalCompositeOperation = "source-over";
        };
        o.size();
        return o;
    }

    /* ---------- живая звезда в плите ---------- */
    function makeStar(cv) {
        var g = cv.getContext("2d");
        if (!g) return null;
        var o = { cv: cv, W: 0, H: 0, DPR: 1, sp: [], active: false, ph: Math.random() * TAU };
        o.size = function () {
            var r = cv.parentNode.getBoundingClientRect();
            o.DPR = Math.min(window.devicePixelRatio || 1, 1.6);
            o.W = Math.max(2, Math.round(r.width)); o.H = Math.max(2, Math.round(r.height));
            cv.width = Math.round(o.W * o.DPR); cv.height = Math.round(o.H * o.DPR);
            cv.style.width = o.W + "px"; cv.style.height = o.H + "px";
            g.setTransform(o.DPR, 0, 0, o.DPR, 0, 0);
            o.sp.length = 0;
            var n = low ? 4 : 7;
            for (var i = 0; i < n; i++) o.sp.push({ a: Math.random() * TAU, r: .4 + Math.random() * .6, s: .0004 + Math.random() * .0007, w: .6 + Math.random() * 1.2 });
        };
        o.draw = function (t, dt) {
            var cx = o.W / 2, cy = o.H / 2, R = Math.min(o.W, o.H) * .15;
            var pulse = reduced ? 1 : 1 + Math.sin(t / 700 + o.ph) * .06;
            g.clearRect(0, 0, o.W, o.H);
            g.globalCompositeOperation = "lighter";
            var cor = g.createRadialGradient(cx, cy, 0, cx, cy, R * 4.2 * pulse);
            cor.addColorStop(0, rgba(P.blaze, P.light ? .3 : .5));
            cor.addColorStop(.25, rgba(P.beam, P.light ? .16 : .28));
            cor.addColorStop(.6, rgba(P.plasma, .1));
            cor.addColorStop(1, rgba(P.plasma, 0));
            g.fillStyle = cor; g.beginPath(); g.arc(cx, cy, R * 4.2 * pulse, 0, TAU); g.fill();
            g.strokeStyle = rgba(P.blaze, .3); g.lineWidth = 1;
            g.beginPath(); g.moveTo(cx - R * 3.2, cy); g.lineTo(cx + R * 3.2, cy); g.stroke();
            g.beginPath(); g.moveTo(cx, cy - R * 3.2); g.lineTo(cx, cy + R * 3.2); g.stroke();
            for (var i = 0; i < o.sp.length; i++) {
                var s = o.sp[i];
                if (!reduced) s.a += s.s * dt;
                var x = cx + Math.cos(s.a) * R * (2.1 + s.r * 1.7);
                var y = cy + Math.sin(s.a) * R * (2.1 + s.r * 1.7) * .55;
                g.fillStyle = rgba(P.beam, .5);
                g.beginPath(); g.arc(x, y, s.w, 0, TAU); g.fill();
            }
            var core = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.15 * pulse);
            core.addColorStop(0, "#fff");
            core.addColorStop(.4, rgba(P.blaze, .95));
            core.addColorStop(1, rgba(P.beam, 0));
            g.fillStyle = core; g.beginPath(); g.arc(cx, cy, R * 1.15 * pulse, 0, TAU); g.fill();
            g.globalCompositeOperation = "source-over";
        };
        o.size();
        return o;
    }
    function buildStars() {
        stars.length = 0;
        each(document.querySelectorAll(".wr-star canvas"), function (cv) {
            var s = makeStar(cv);
            if (!s) return;
            stars.push(s);
            if ("IntersectionObserver" in window) {
                new IntersectionObserver(function (es) {
                    s.active = es[0].isIntersecting;
                    if (s.active) { if (reduced) s.draw(performance.now(), 16); else kick(); }
                }, { threshold: 0 }).observe(cv.parentNode);
            } else s.active = true;
        });
    }

    /* ---------- цикл ---------- */
    function anyStar() { for (var i = 0; i < stars.length; i++) if (stars[i].active) return true; return false; }
    function frame(now) {
        if (!running) { raf = null; return; }
        raf = requestAnimationFrame(frame);
        var dt = last ? Math.min(64, now - last) : 16;
        last = now;
        ptr.x += (ptr.tx - ptr.x) * .07; ptr.y += (ptr.ty - ptr.y) * .07;
        if (lightEl) {
            lightEl.style.setProperty("--lx", (ptr.x * 100).toFixed(1) + "%");
            lightEl.style.setProperty("--ly", (ptr.y * 100).toFixed(1) + "%");
        }
        if (sky) {
            skyAcc += dt;
            var step = low ? 1000 / 30 : 0;
            if (!step || skyAcc >= step) { sky.draw(now, step ? skyAcc : dt); skyAcc = 0; }
        }
        for (var i = 0; i < stars.length; i++) if (stars[i].active) stars[i].draw(now, dt);
    }
    function kick() {
        if (reduced) { staticFrame(); return; }
        if (running || hidden) return;
        running = true; last = 0; raf = requestAnimationFrame(frame);
    }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = null; last = 0; }
    function staticFrame() {
        if (sky) sky.draw(performance.now(), 16);
        for (var i = 0; i < stars.length; i++) if (stars[i].active) stars[i].draw(performance.now(), 16);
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
        buildStars();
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
                for (var i = 0; i < stars.length; i++) stars[i].size();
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
            if (sky) sky.bake();
            if (reduced) staticFrame();
        }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
        if (reduced) staticFrame(); else kick();
    });
})();