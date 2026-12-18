/* tool/pages/about.js — «Об NibaLlJ».
Печать: яркость → альфа, радиальное затухание края, свет рассеивается в страницу; при недоступном
canvas — img с маской и screen; при отсутствии файла — рисуется своя гептаграмма.
Космос: дешёвое звёздное поле. Река времени и треснутое зеркало оживают только в виде.
Один rAF на все слои, остановка вне вида и в скрытой вкладке, статичный кадр при reduced-motion.
Звука нет по замыслу страницы. */
(function () {
    "use strict";
    if (window.AB_PAGE) return;
    window.AB_PAGE = true;
    var MK = window.MK || null;
    var root = document.documentElement;
    var reduced = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    var TAU = Math.PI * 2;
    var $ = function (id) { return document.getElementById(id); };
    var each = function (l, f) { Array.prototype.forEach.call(l || [], f); };
    var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
    var P = {};
    var low = (navigator.hardwareConcurrency || 4) <= 4 || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    var skyCv = $("abSky"), riverCv = $("abRiver"), sealCv = $("abSeal"), sealImg = $("abSealImg"), echoCv = $("abSealEcho");
    var sealPar = $("abSealPar"), sealTilt = $("abSealTilt"), lightEl = $("abLight"), mirror = $("abMirror");
    var sealSrc = null, sky = null, river = null;
    var running = false, raf = null, last = 0, skyAcc = 0;
    var riverOn = false, hidden = false;
    var ptr = { x: .72, y: .26, tx: .72, ty: .26, mx: .5, my: .4, tmx: .5, tmy: .4 };
    var ready = MK && MK.ready ? MK.ready : Promise.resolve();

    function readPal() {
        var cs = getComputedStyle(root);
        function v(n, f) { var s = cs.getPropertyValue(n).trim(); return s || f; }
        P.star = v("--text", "#F0E6EA"); P.cold = v("--cold", "#5B8FD6"); P.violet = v("--violet", "#8B6BD9");
        P.seal = v("--seal", "#FF2A1F"); P.ember = v("--ember", "#FF6A4D"); P.rose = v("--rose", "#C08FA6");
        P.bg = v("--bg", "#070409"); P.light = root.getAttribute("data-theme") === "light";
    }
    function rgb(h) {
        h = String(h).replace("#", "").trim();
        if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        var n = parseInt(h, 16);
        if (isNaN(n)) return [240, 230, 234];
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    function rgba(h, a) { var c = rgb(h); return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + clamp(a, 0, 1).toFixed(3) + ")"; }

    /* ---------- печать ---------- */
    function drawFallbackSeal(g, S) {
        var c = S / 2, R = S * .44;
        g.clearRect(0, 0, S, S);
        g.save();
        g.strokeStyle = rgba(P.seal, .9); g.lineWidth = S * .006;
        g.shadowColor = rgba(P.seal, .8); g.shadowBlur = S * .03;
        [R, R * .93, R * .78].forEach(function (r) { g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); });
        function star(step, r, alpha) {
            g.strokeStyle = rgba(P.seal, alpha); g.beginPath();
            for (var i = 0; i <= 7; i++) {
                var a = -Math.PI / 2 + (i * step % 7) * TAU / 7;
                var x = c + Math.cos(a) * r, y = c + Math.sin(a) * r;
                i ? g.lineTo(x, y) : g.moveTo(x, y);
            }
            g.closePath(); g.stroke();
        }
        star(3, R * .78, .95); star(2, R * .62, .5);
        g.strokeStyle = rgba(P.ember, .8);
        g.beginPath(); g.arc(c, c, R * .2, 0, TAU); g.stroke();
        g.beginPath(); g.arc(c, c, R * .14, 0, TAU); g.stroke();
        g.strokeStyle = rgba(P.seal, .7); g.lineWidth = S * .004;
        for (var k = 0; k < 7; k++) {
            var a2 = -Math.PI / 2 + k * TAU / 7;
            g.beginPath();
            g.moveTo(c + Math.cos(a2) * R * .93, c + Math.sin(a2) * R * .93);
            g.lineTo(c + Math.cos(a2) * R, c + Math.sin(a2) * R);
            g.stroke();
        }
        g.restore();
    }
    function paintSealCanvas(cv, size, alpha) {
        if (!cv) return;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var px = Math.max(2, Math.round(size * dpr));
        cv.width = px; cv.height = px;
        var g = cv.getContext("2d");
        if (!g) return;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, px, px);
        g.globalAlpha = alpha == null ? 1 : alpha;
        if (sealSrc) g.drawImage(sealSrc, 0, 0, px, px);
        else drawFallbackSeal(g, px);
        g.globalAlpha = 1;
    }
    function buildSeal() {
        var box = sealCv ? sealCv.parentNode : null;
        var size = box ? Math.max(120, Math.round(box.getBoundingClientRect().width)) : 420;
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
                    var a = Math.pow(clamp((mx - .035) / .965, 0, 1), .85);
                    var dx = (x - c) / c;
                    var rr = Math.sqrt(dx * dx + dy * dy);
                    a *= 1 - smooth(.84, 1.0, rr);
                    d[i + 3] = Math.round(255 * a);
                }
            }
            g.putImageData(data, 0, 0);
            sealSrc = off;
            if (sealImg) sealImg.hidden = true;
            if (sealCv) sealCv.hidden = false;
            paintSealCanvas(sealCv, size, 1);
            paintEcho();
        };
        img.onerror = function () {
            sealSrc = null;
            if (sealImg) sealImg.hidden = true;
            if (sealCv) sealCv.hidden = false;
            paintSealCanvas(sealCv, size, 1);
            paintEcho();
        };
        img.src = "image/astarot.png";
    }
    function useImgFallback() {
        if (sealCv) sealCv.hidden = true;
        if (sealImg) sealImg.hidden = false;
        if (echoCv) echoCv.parentNode.style.display = "none";
    }
    function paintEcho() {
        if (!echoCv || !sealSrc) return;
        var box = echoCv.parentNode;
        var size = Math.max(120, Math.round(box.getBoundingClientRect().width));
        paintSealCanvas(echoCv, size, 1);
    }

    /* ---------- звёздное поле ---------- */
    function makeSky() {
        if (!skyCv) return null;
        var g = skyCv.getContext("2d");
        if (!g) return null;
        var o = { W: 0, H: 0, DPR: 1, stars: [], far: null, drift: 0 };
        o.bake = function () {
            var w = Math.max(2, Math.round(o.W * .7)), h = Math.max(2, Math.round(o.H * .7));
            var c = document.createElement("canvas"); c.width = w; c.height = h;
            var q = c.getContext("2d");
            var n = low ? 900 : 1800;
            for (var i = 0; i < n; i++) {
                var a = .04 + Math.pow(Math.random(), 2.2) * .3;
                q.fillStyle = rgba(Math.random() < .12 ? P.cold : P.star, a);
                q.beginPath(); q.arc(Math.random() * w, Math.random() * h, .3 + Math.random() * .6, 0, TAU); q.fill();
            }
            o.far = c;
        };
        o.size = function () {
            o.DPR = Math.min(window.devicePixelRatio || 1, low ? 1.25 : 1.6);
            o.W = window.innerWidth; o.H = window.innerHeight;
            skyCv.width = Math.round(o.W * o.DPR); skyCv.height = Math.round(o.H * o.DPR);
            skyCv.style.width = o.W + "px"; skyCv.style.height = o.H + "px";
            g.setTransform(o.DPR, 0, 0, o.DPR, 0, 0);
            o.stars.length = 0;
            var n = low ? 70 : 130;
            for (var i = 0; i < n; i++) {
                o.stars.push({
                    x: Math.random(), y: Math.random(), z: .3 + Math.random() * .7,
                    r: .5 + Math.pow(Math.random(), 2.4) * 2.2, ph: Math.random() * TAU, tw: .4 + Math.random() * 1.2,
                    c: i % 9 === 0 ? P.cold : (i % 13 === 0 ? P.rose : P.star), a: .3 + Math.pow(Math.random(), 1.6) * .6
                });
            }
            o.bake();
        };
        o.draw = function (t) {
            g.clearRect(0, 0, o.W, o.H);
            if (o.far) {
                g.globalAlpha = P.light ? .35 : .85;
                var fx = (-o.drift * .12) % o.W, fy = (-o.drift * .06) % o.H;
                g.drawImage(o.far, fx, fy, o.W, o.H);
                g.drawImage(o.far, fx + o.W, fy, o.W, o.H);
                g.drawImage(o.far, fx, fy + o.H, o.W, o.H);
                g.globalAlpha = 1;
            }
            g.globalCompositeOperation = "lighter";
            for (var i = 0; i < o.stars.length; i++) {
                var s = o.stars[i];
                var x = (s.x * o.W + o.drift * s.z * 26) % o.W; if (x < 0) x += o.W;
                var y = (s.y * o.H + o.drift * s.z * 12) % o.H; if (y < 0) y += o.H;
                var tw = reduced ? .85 : .78 + Math.sin(t / 1100 * s.tw + s.ph) * .22;
                var a = s.a * tw * (P.light ? .4 : 1);
                var rr = s.r * (.7 + s.z);
                var gr = g.createRadialGradient(x, y, 0, x, y, rr * 4);
                gr.addColorStop(0, rgba(s.c, a)); gr.addColorStop(.28, rgba(s.c, a * .22)); gr.addColorStop(1, rgba(s.c, 0));
                g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr * 4, 0, TAU); g.fill();
                g.fillStyle = rgba(s.c, a * .9); g.beginPath(); g.arc(x, y, rr * .5, 0, TAU); g.fill();
            }
            g.globalCompositeOperation = "source-over";
        };
        o.size();
        return o;
    }

    /* ---------- река времени ---------- */
    function makeRiver() {
        if (!riverCv) return null;
        var g = riverCv.getContext("2d");
        if (!g) return null;
        var o = { W: 0, H: 0, DPR: 1, parts: [], bands: [] };
        o.size = function () {
            var r = riverCv.parentNode.getBoundingClientRect();
            o.DPR = Math.min(window.devicePixelRatio || 1, 1.6);
            o.W = Math.max(2, Math.round(r.width)); o.H = Math.max(2, Math.round(r.height));
            riverCv.width = Math.round(o.W * o.DPR); riverCv.height = Math.round(o.H * o.DPR);
            riverCv.style.width = o.W + "px"; riverCv.style.height = o.H + "px";
            g.setTransform(o.DPR, 0, 0, o.DPR, 0, 0);
            o.parts.length = 0; o.bands.length = 0;
            var n = low ? 46 : 92;
            for (var i = 0; i < n; i++) {
                o.parts.push({
                    x: Math.random(), y: .12 + Math.random() * .76, d: .25 + Math.random() * .75,
                    v: .00004 + Math.random() * .00013, len: .02 + Math.random() * .07,
                    ph: Math.random() * TAU, a: .12 + Math.random() * .4,
                    c: i % 5 === 0 ? P.violet : (i % 7 === 0 ? P.seal : P.cold)
                });
            }
            for (var k = 0; k < 3; k++) o.bands.push({ y: .28 + k * .22, amp: .05 + k * .02, sp: .00016 + k * .00007, ph: k * 1.7, c: k === 1 ? P.violet : P.cold });
        };
        o.draw = function (t, dt) {
            g.clearRect(0, 0, o.W, o.H);
            g.globalCompositeOperation = "lighter";
            for (var b = 0; b < o.bands.length; b++) {
                var bd = o.bands[b];
                g.strokeStyle = rgba(bd.c, P.light ? .1 : .16);
                g.lineWidth = 1.2;
                g.beginPath();
                for (var x = 0; x <= o.W; x += 8) {
                    var u = x / o.W;
                    var y = (bd.y + Math.sin(u * 5.2 + t * bd.sp + bd.ph) * bd.amp) * o.H;
                    x ? g.lineTo(x, y) : g.moveTo(x, y);
                }
                g.stroke();
            }
            for (var i = 0; i < o.parts.length; i++) {
                var p = o.parts[i];
                if (!reduced) { p.x += p.v * dt * (.4 + p.d); if (p.x > 1.12) { p.x = -.12; p.y = .12 + Math.random() * .76; } }
                var y = (p.y + Math.sin(t * .0004 + p.ph) * .022) * o.H;
                var x0 = p.x * o.W, x1 = x0 - p.len * o.W * (.5 + p.d);
                var a = p.a * (P.light ? .5 : 1) * (.55 + p.d * .6);
                var gr = g.createLinearGradient(x1, y, x0, y);
                gr.addColorStop(0, rgba(p.c, 0)); gr.addColorStop(1, rgba(p.c, a));
                g.strokeStyle = gr; g.lineWidth = .6 + p.d * 1.3;
                g.beginPath(); g.moveTo(x1, y); g.lineTo(x0, y); g.stroke();
            }
            g.globalCompositeOperation = "source-over";
        };
        o.size();
        return o;
    }

    /* ---------- цикл ---------- */
    function needSky() { return !hidden && !!sky; }
    function needRiver() { return !hidden && riverOn && !!river; }
    function frame(now) {
        if (!running) { raf = null; return; }
        if (!needSky() && !needRiver()) { running = false; raf = null; last = 0; return; }
        raf = requestAnimationFrame(frame);
        var dt = last ? Math.min(64, now - last) : 16;
        last = now;
        ptr.x += (ptr.tx - ptr.x) * .07; ptr.y += (ptr.ty - ptr.y) * .07;
        ptr.mx += (ptr.tmx - ptr.mx) * .09; ptr.my += (ptr.tmy - ptr.my) * .09;
        if (lightEl) { lightEl.style.setProperty("--lx", (ptr.x * 100).toFixed(1) + "%"); lightEl.style.setProperty("--ly", (ptr.y * 100).toFixed(1) + "%"); }
        if (mirror) { mirror.style.setProperty("--mx", (ptr.mx * 100).toFixed(1) + "%"); mirror.style.setProperty("--my", (ptr.my * 100).toFixed(1) + "%"); }
        if (sealTilt) {
            sealTilt.style.setProperty("--ty", ((ptr.x - .5) * 7).toFixed(2) + "deg");
            sealTilt.style.setProperty("--tx", ((.5 - ptr.y) * 5).toFixed(2) + "deg");
        }
        if (needSky()) {
            skyAcc += dt;
            var step = low ? 1000 / 30 : 0;
            if (!step || skyAcc >= step) { sky.drift += (step ? skyAcc : dt) * .004; sky.draw(now); skyAcc = 0; }
        }
        if (needRiver()) river.draw(now, dt);
    }
    function kick() {
        if (reduced) { staticFrame(); return; }
        if (running || hidden) return;
        if (!needSky() && !needRiver()) return;
        running = true; last = 0; raf = requestAnimationFrame(frame);
    }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = null; last = 0; }
    function staticFrame() {
        if (sky) sky.draw(performance.now());
        if (river && riverOn) river.draw(performance.now(), 16);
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
        if (MK && MK.reveal) MK.reveal(document); else revealFallback();
        hueShift();
        sky = makeSky();
        river = makeRiver();
        buildSeal();
        if (riverCv && "IntersectionObserver" in window) {
            new IntersectionObserver(function (es) {
                riverOn = es[0].isIntersecting;
                if (riverOn) { if (reduced) staticFrame(); else kick(); }
            }, { threshold: 0 }).observe(riverCv.parentNode);
        } else riverOn = true;
        var stick = false;
        window.addEventListener("scroll", function () {
            if (stick) return;
            stick = true;
            requestAnimationFrame(function () {
                stick = false;
                if (sealPar && !reduced) sealPar.style.transform = "translate3d(0," + (Math.min(window.scrollY, 900) * .06).toFixed(1) + "px,0)";
                if (!running) kick();
            });
        }, { passive: true });
        if (!reduced) {
            window.addEventListener("pointermove", function (e) {
                if (e.pointerType === "touch") return;
                ptr.tx = e.clientX / Math.max(1, window.innerWidth);
                ptr.ty = e.clientY / Math.max(1, window.innerHeight);
                if (mirror) {
                    var r = mirror.getBoundingClientRect();
                    if (e.clientY >= r.top - 120 && e.clientY <= r.bottom + 120) {
                        ptr.tmx = clamp((e.clientX - r.left) / Math.max(1, r.width), 0, 1);
                        ptr.tmy = clamp((e.clientY - r.top) / Math.max(1, r.height), 0, 1);
                    }
                }
            }, { passive: true });
        }
        var rt = null;
        window.addEventListener("resize", function () {
            clearTimeout(rt);
            rt = setTimeout(function () {
                if (sky) sky.size();
                if (river) river.size();
                if (sealCv && !sealCv.hidden) {
                    var box = sealCv.parentNode;
                    paintSealCanvas(sealCv, Math.max(120, Math.round(box.getBoundingClientRect().width)), 1);
                }
                paintEcho();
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