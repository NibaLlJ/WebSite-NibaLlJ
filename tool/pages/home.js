/* tool/pages/home.js — космос главной: реалистичные звёзды, Млечный Путь, спиральная галактика, WebGL-чёрная дыра.
Звёзды: спектральные цвета, гало, дифракционные лучи, мерцание, распределение по яркости.
Млечный Путь: запечённый пояс из тысяч микрозвёзд с пылевыми разрывами и тёплым балджем.
Галактика: логарифмические рукава, балдж/бар, HII-области, силуэтные пылевые полосы; вращение в плоскости диска.
Чёрная дыра: интеграция траекторий фотонов (Шварцшильд), линзирование фона, фотонное кольцо, диск с доплером.
Оптимизация: один rAF; рендер только когда слой видим и вкладка активна; спрайты пекутся один раз;
адаптация разрешения/шагов по FPS; при слабом GPU — упрощение или отключение WebGL с переходом на 2D. */
(function () {
    "use strict";
    if (window.HM_HOME) return;
    window.HM_HOME = true;
    var MK = window.MK || null;
    var mq = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
    var reduce = !!mq.matches;
    var root = document.documentElement;
    var TAU = 6.28318530718;
    var starCv = document.getElementById("hmSpace");
    var finale = document.querySelector(".hm-finale");
    var mark = document.getElementById("hmMark");
    var stageEl = document.getElementById("hmStage");
    var depthEl = document.getElementById("hmDepth");
    var coordEl = document.getElementById("hmCoord");
    var modeEl = null;
    var P = {};
    var p = 0, qP = 0, inFinale = false, hidden = false;
    var ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    var running = false, raf = null, last = 0;
    var starAcc = 0, bhAcc = 0;
    var BH = null, bhOn = false, bhMode = "2d";
    var perf = { tier: "high", scale: .8, steps: 128, jets: 1, grain: .028, stars: 300, motes: 40, meteors: true, cap: 1600, fpsCap: 0, far: 3200, band: 7000, gal: 22000, galSize: 1200, bandScale: .8 };
    var fps = { n: 0, sum: 0, cool: 0, down: 0 };
    var ready = MK && MK.ready ? MK.ready : Promise.resolve();

    /* ---------- палитра из токенов ---------- */
    function readPal() {
        var cs = getComputedStyle(root);
        function v(n, f) { var s = cs.getPropertyValue(n).trim(); return s || f; }
        P.star = v("--text", "#E9EEFB"); P.cold = v("--spirit", "#7FB4E8"); P.dust = v("--violet", "#8F7BD8");
        P.ember = v("--amber", "#E8B45A"); P.rose = v("--uv", "#D88FA6"); P.teal = v("--emf", "#5AD8C0"); P.bg = v("--bg", "#04060F");
        P.light = root.getAttribute("data-theme") === "light" ? 1 : 0;
    }
    function rgb(h) {
        h = String(h).replace("#", "").trim();
        if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        var n = parseInt(h, 16);
        if (isNaN(n)) return [233, 238, 251];
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    function rgba(h, a) { var c = rgb(h); return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + Math.max(0, Math.min(1, a)).toFixed(3) + ")"; }
    function mixc(h1, h2, t) {
        var a = rgb(h1), b = rgb(h2);
        return "rgb(" + Math.round(a[0] + (b[0] - a[0]) * t) + "," + Math.round(a[1] + (b[1] - a[1]) * t) + "," + Math.round(a[2] + (b[2] - a[2]) * t) + ")";
    }
    function gl3(h) { var c = rgb(h); return [c[0] / 255, c[1] / 255, c[2] / 255]; }
    function smooth(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
    function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }

    /* ---------- ступени нагрузки ---------- */
    function guessTier() {
        var cores = navigator.hardwareConcurrency || 4;
        var mem = navigator.deviceMemory || 4;
        var mob = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 760;
        var t = (mob || cores <= 4 || mem <= 3) ? "low" : (cores >= 8 && mem >= 8 ? "high" : "mid");
        if (reduce) t = "low";
        setTier(t);
    }
    function setTier(t) {
        perf.tier = t;
        if (t === "high") { perf.scale = .8; perf.steps = 128; perf.jets = 1; perf.grain = .028; perf.stars = 300; perf.motes = 40; perf.meteors = true; perf.cap = 1600; perf.fpsCap = 0; perf.far = 3200; perf.band = 7000; perf.gal = 22000; perf.galSize = 1200; perf.bandScale = .8; }
        else if (t === "mid") { perf.scale = .62; perf.steps = 88; perf.jets = 0; perf.grain = .02; perf.stars = 200; perf.motes = 24; perf.meteors = true; perf.cap = 1360; perf.fpsCap = 0; perf.far = 2000; perf.band = 4200; perf.gal = 13000; perf.galSize = 1000; perf.bandScale = .65; }
        else { perf.scale = .45; perf.steps = 56; perf.jets = 0; perf.grain = 0; perf.stars = 110; perf.motes = 12; perf.meteors = false; perf.cap = 1100; perf.fpsCap = 30; perf.far = 1100; perf.band = 2200; perf.gal = 6000; perf.galSize = 760; perf.bandScale = .5; }
        root.setAttribute("data-perf", t);
    }
    function paintMode() {
        if (!modeEl) return;
        modeEl.textContent = bhMode === "webgl"
            ? "ядро: webgl · " + perf.scale.toFixed(2) + "× · " + perf.steps + " шаг."
            : (bhMode === "2d" ? "ядро: упрощено · 2d" : "ядро: статично");
    }

    /* ---------- 2D слой ---------- */
    var S = null;
    var SPECTRA = ["#9db4ff", "#f4f6ff", "#ffe9c4", "#ffc98a", "#ff9d7a"];
    function starLayer() {
        if (!starCv) return null;
        var ctx = starCv.getContext("2d", { alpha: true });
        if (!ctx) return null;
        var o = { cv: starCv, ctx: ctx, W: 0, H: 0, DPR: 1, stars: [], motes: [], meteors: [], meteorIn: 5000, neb: null, band: null, far: null, gal: null, hole: null, sprites: [], par: 0 };

        /* спрайты звёзд: гало + ядро + дифракционные лучи, по спектральным классам */
        function bakeSprites() {
            o.sprites.length = 0;
            for (var k = 0; k < SPECTRA.length; k++) {
                var c = document.createElement("canvas"); c.width = c.height = 64;
                var g = c.getContext("2d"), col = SPECTRA[k], cx = 32;
                g.globalCompositeOperation = "lighter";
                var hg = g.createRadialGradient(cx, cx, 0, cx, cx, 30);
                hg.addColorStop(0, rgba(col, .5)); hg.addColorStop(.22, rgba(col, .14)); hg.addColorStop(1, rgba(col, 0));
                g.fillStyle = hg; g.fillRect(0, 0, 64, 64);
                for (var s = 0; s < 4; s++) {
                    var ang = s * Math.PI / 2 + Math.PI / 4 * 0;
                    var ex = cx + Math.cos(ang) * 30, ey = cx + Math.sin(ang) * 30;
                    var lg = g.createLinearGradient(cx, cx, ex, ey);
                    lg.addColorStop(0, rgba(col, .38)); lg.addColorStop(1, rgba(col, 0));
                    g.strokeStyle = lg; g.lineWidth = 1;
                    g.beginPath(); g.moveTo(cx, cx); g.lineTo(ex, ey); g.stroke();
                }
                var cg = g.createRadialGradient(cx, cx, 0, cx, cx, 5);
                cg.addColorStop(0, "rgba(255,255,255,.98)"); cg.addColorStop(.35, rgba(col, .9)); cg.addColorStop(1, rgba(col, 0));
                g.fillStyle = cg; g.beginPath(); g.arc(cx, cx, 5, 0, TAU); g.fill();
                o.sprites.push(c);
            }
        }

        /* туманность + далёкие галактики-пятна */
        function bakeNeb() {
            var nw = Math.max(2, Math.round(o.W * .5)), nh = Math.max(2, Math.round(o.H * .5));
            var nc = document.createElement("canvas"); nc.width = nw; nc.height = nh;
            var g = nc.getContext("2d");
            g.globalCompositeOperation = "lighter";
            var blobs = [[.24, .3, .58, P.dust, .15], [.8, .62, .5, P.cold, .12], [.5, .88, .46, P.rose, .07]];
            for (var i = 0; i < blobs.length; i++) {
                var b = blobs[i], r = Math.max(nw, nh) * b[2];
                var rg = g.createRadialGradient(nw * b[0], nh * b[1], 0, nw * b[0], nh * b[1], r);
                rg.addColorStop(0, rgba(b[3], b[4])); rg.addColorStop(.55, rgba(b[3], b[4] * .35)); rg.addColorStop(1, rgba(b[3], 0));
                g.fillStyle = rg; g.fillRect(0, 0, nw, nh);
            }
            var sm = [[.16, .68, .05, -.5], [.86, .22, .04, .7], [.62, .12, .03, .2]];
            for (i = 0; i < sm.length; i++) {
                var s2 = sm[i];
                g.save(); g.translate(nw * s2[0], nh * s2[1]); g.rotate(s2[3]); g.scale(1, .45);
                var sr = Math.max(nw, nh) * s2[2];
                var sg = g.createRadialGradient(0, 0, 0, 0, 0, sr);
                sg.addColorStop(0, rgba(P.star, .30)); sg.addColorStop(.3, rgba(P.ember, .12)); sg.addColorStop(1, rgba(P.cold, 0));
                g.fillStyle = sg; g.beginPath(); g.arc(0, 0, sr, 0, TAU); g.fill();
                g.restore();
            }
            o.neb = nc;
        }

        /* Млечный Путь: пояс микрозвёзд + пылевые разрывы + балдж */
        function bakeBand() {
            var sc = perf.bandScale;
            var W = Math.max(2, Math.min(1600, Math.round(o.W * sc))), H = Math.max(2, Math.min(1600, Math.round(o.H * sc)));
            var c = document.createElement("canvas"); c.width = W; c.height = H;
            var g = c.getContext("2d");
            g.translate(W * .5, H * .44); g.rotate(-.32);
            g.globalCompositeOperation = "lighter";
            for (var s = -1; s <= 1; s++) {
                g.save(); g.translate(s * W * .30, 0); g.scale(1, .20);
                var r = H * 1.05;
                var rg = g.createRadialGradient(0, 0, 0, 0, 0, r);
                rg.addColorStop(0, rgba(P.star, .10)); rg.addColorStop(.4, rgba(P.cold, .05)); rg.addColorStop(1, rgba(P.cold, 0));
                g.fillStyle = rg; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
                g.restore();
            }
            g.save(); g.translate(W * .30, 0); g.scale(1, .5);
            var bg = g.createRadialGradient(0, 0, 0, 0, 0, H * .5);
            bg.addColorStop(0, rgba(P.ember, .14)); bg.addColorStop(1, rgba(P.ember, 0));
            g.fillStyle = bg; g.beginPath(); g.arc(0, 0, H * .5, 0, TAU); g.fill();
            g.restore();
            var N = perf.band;
            for (var i = 0; i < N; i++) {
                var x = (Math.random() - .5) * W * 1.3;
                var y = gauss() * H * .10;
                var a = .05 + Math.pow(Math.random(), 2.2) * .5;
                var r2 = .3 + Math.random() * .75;
                var col = Math.random() < .12 ? P.cold : (Math.random() < .06 ? P.ember : P.star);
                g.fillStyle = rgba(col, a);
                g.beginPath(); g.arc(x, y, r2, 0, TAU); g.fill();
            }
            g.globalCompositeOperation = "destination-out";
            var D = perf.tier === "high" ? 260 : perf.tier === "mid" ? 170 : 90;
            for (i = 0; i < D; i++) {
                var dx = (Math.random() - .5) * W * 1.2;
                var dy = gauss() * H * .035 + H * .015;
                var dr = H * (.02 + Math.random() * .05);
                var dg = g.createRadialGradient(dx, dy, 0, dx, dy, dr);
                dg.addColorStop(0, "rgba(0,0,0," + (.18 + Math.random() * .24).toFixed(2) + ")"); dg.addColorStop(1, "rgba(0,0,0,0)");
                g.fillStyle = dg; g.beginPath(); g.arc(dx, dy, dr, 0, TAU); g.fill();
            }
            g.globalCompositeOperation = "source-over";
            o.band = c;
        }

        /* дальняя звёздная пыль */
        function bakeFar() {
            var W = Math.max(2, Math.round(o.W * .7)), H = Math.max(2, Math.round(o.H * .7));
            var c = document.createElement("canvas"); c.width = W; c.height = H;
            var g = c.getContext("2d");
            for (var i = 0; i < perf.far; i++) {
                var a = .04 + Math.pow(Math.random(), 2) * .34;
                g.fillStyle = rgba(Math.random() < .1 ? P.cold : P.star, a);
                g.beginPath(); g.arc(Math.random() * W, Math.random() * H, .3 + Math.random() * .6, 0, TAU); g.fill();
            }
            o.far = c;
        }

        /* полноценная спиральная галактика + резервная дыра */
        function bakeDeep() {
            var GS = perf.galSize;
            var gc = document.createElement("canvas"); gc.width = gc.height = GS;
            var g = gc.getContext("2d"), c = GS / 2, R = GS * .46;
            g.globalCompositeOperation = "lighter";
            var hg = g.createRadialGradient(c, c, 0, c, c, R * 1.12);
            hg.addColorStop(0, rgba(P.dust, .10)); hg.addColorStop(.5, rgba(P.cold, .05)); hg.addColorStop(1, rgba(P.cold, 0));
            g.fillStyle = hg; g.beginPath(); g.arc(c, c, R * 1.12, 0, TAU); g.fill();
            var N = perf.gal;
            for (var i = 0; i < N; i++) {
                var t = Math.pow(Math.random(), .72);
                var arm = i % 2, minor = (i % 7 === 0);
                var r = R * (.10 + .90 * t);
                var th = arm * Math.PI + t * 4.1 + (minor ? .55 : 0) + gauss() * .10 * (.4 + t);
                var spread = gauss() * R * .045 * (.35 + t * 1.1);
                var x = c + Math.cos(th) * r - Math.sin(th) * spread;
                var y = c + Math.sin(th) * r + Math.cos(th) * spread;
                var col = t < .20 ? mixc(P.ember, P.star, Math.random() * .8) : (Math.random() < .14 ? mixc(P.rose, P.star, .4) : mixc(P.cold, P.star, Math.random() * .7));
                g.globalAlpha = (.10 + Math.random() * .5) * (1 - t * .55);
                g.fillStyle = col;
                g.beginPath(); g.arc(x, y, .4 + Math.random() * 1.3, 0, TAU); g.fill();
            }
            g.globalAlpha = 1;
            var K = perf.tier === "low" ? 26 : 64;
            for (i = 0; i < K; i++) {
                var kt = .22 + Math.random() * .72, ka = i % 2, kr2 = R * (.10 + .90 * kt);
                var kth = ka * Math.PI + kt * 4.1 + gauss() * .06;
                var kx = c + Math.cos(kth) * kr2, ky = c + Math.sin(kth) * kr2;
                var kr = GS * (.006 + Math.random() * .014);
                var kg = g.createRadialGradient(kx, ky, 0, kx, ky, kr);
                kg.addColorStop(0, rgba(P.rose, .5)); kg.addColorStop(.4, rgba(P.uv, .22)); kg.addColorStop(1, rgba(P.uv, 0));
                g.fillStyle = kg; g.beginPath(); g.arc(kx, ky, kr, 0, TAU); g.fill();
            }
            var bg = g.createRadialGradient(c, c, 0, c, c, R * .34);
            bg.addColorStop(0, rgba(P.star, .85)); bg.addColorStop(.25, rgba(P.ember, .45)); bg.addColorStop(.6, rgba(P.ember, .14)); bg.addColorStop(1, rgba(P.ember, 0));
            g.fillStyle = bg; g.beginPath(); g.arc(c, c, R * .34, 0, TAU); g.fill();
            g.save(); g.translate(c, c); g.rotate(.6); g.scale(1, .42);
            var bar = g.createRadialGradient(0, 0, 0, 0, 0, R * .42);
            bar.addColorStop(0, rgba(P.ember, .35)); bar.addColorStop(1, rgba(P.ember, 0));
            g.fillStyle = bar; g.beginPath(); g.arc(0, 0, R * .42, 0, TAU); g.fill();
            g.restore();
            g.globalCompositeOperation = "destination-out";
            var D = perf.tier === "low" ? 420 : 1100;
            for (i = 0; i < D; i++) {
                var dt2 = Math.pow(Math.random(), .8), da = i % 2, dr2 = R * (.12 + .86 * dt2);
                var dth = da * Math.PI + dt2 * 4.1 - .20 + gauss() * .05;
                var dx2 = c + Math.cos(dth) * dr2, dy2 = c + Math.sin(dth) * dr2;
                var dr = GS * (.004 + Math.random() * .012);
                var dg = g.createRadialGradient(dx2, dy2, 0, dx2, dy2, dr);
                dg.addColorStop(0, "rgba(0,0,0," + (.16 + Math.random() * .22).toFixed(2) + ")"); dg.addColorStop(1, "rgba(0,0,0,0)");
                g.fillStyle = dg; g.beginPath(); g.arc(dx2, dy2, dr, 0, TAU); g.fill();
            }
            g.globalCompositeOperation = "source-over";
            o.gal = gc;
            /* резервная дыра */
            var hs = 640, hc = document.createElement("canvas"); hc.width = hc.height = hs;
            var h = hc.getContext("2d"), hx = hs / 2, hy = hs / 2, HR = hs * .44, sh = HR * .30;
            h.globalCompositeOperation = "lighter";
            var hgl = h.createRadialGradient(hx, hy, sh * .9, hx, hy, HR * 1.45);
            hgl.addColorStop(0, rgba(P.ember, .34)); hgl.addColorStop(.4, rgba(P.rose, .16)); hgl.addColorStop(1, rgba(P.rose, 0));
            h.fillStyle = hgl; h.beginPath(); h.arc(hx, hy, HR * 1.45, 0, TAU); h.fill();
            h.save(); h.translate(hx, hy); h.scale(1, .3); h.rotate(-.16);
            var dg2 = h.createRadialGradient(0, 0, sh * .95, 0, 0, HR * 1.3);
            dg2.addColorStop(0, rgba(P.star, 0)); dg2.addColorStop(.2, rgba(P.ember, .62)); dg2.addColorStop(.55, rgba(P.rose, .3)); dg2.addColorStop(1, rgba(P.rose, 0));
            h.fillStyle = dg2; h.beginPath(); h.arc(0, 0, HR * 1.3, 0, TAU); h.fill();
            var dp = h.createLinearGradient(-HR * 1.3, 0, HR * 1.3, 0);
            dp.addColorStop(0, rgba(P.star, .5)); dp.addColorStop(.45, rgba(P.star, .05)); dp.addColorStop(1, rgba(P.star, 0));
            h.fillStyle = dp; h.beginPath(); h.arc(0, 0, HR * 1.22, 0, TAU); h.fill();
            h.restore();
            h.strokeStyle = rgba(P.star, .5); h.lineWidth = 2;
            h.beginPath(); h.arc(hx, hy, sh * 1.18, Math.PI * 1.04, Math.PI * 1.96); h.stroke();
            h.strokeStyle = rgba(P.cold, .28); h.lineWidth = 1.4;
            h.beginPath(); h.arc(hx, hy, sh * 1.34, Math.PI * .1, Math.PI * .9); h.stroke();
            h.globalCompositeOperation = "source-over";
            var sg2 = h.createRadialGradient(hx, hy, sh * .55, hx, hy, sh * 1.1);
            sg2.addColorStop(0, rgba(P.bg, 1)); sg2.addColorStop(.84, rgba(P.bg, .97)); sg2.addColorStop(1, rgba(P.bg, 0));
            h.fillStyle = sg2; h.beginPath(); h.arc(hx, hy, sh * 1.1, 0, TAU); h.fill();
            h.fillStyle = P.bg; h.beginPath(); h.arc(hx, hy, sh * .95, 0, TAU); h.fill();
            o.hole = hc;
        }

        function seed() {
            o.stars.length = 0; o.motes.length = 0;
            var i;
            for (i = 0; i < perf.stars; i++) {
                var mag = .5 + Math.pow(Math.random(), 2.6) * 3.1;
                o.stars.push({
                    x: Math.random(), y: Math.random(), z: .3 + Math.random() * .7,
                    r: mag, ph: Math.random() * TAU, tw: .4 + Math.random() * 1.4,
                    sp: (Math.random() * SPECTRA.length) | 0,
                    a: .35 + Math.pow(Math.random(), 1.6) * .65
                });
            }
            for (i = 0; i < perf.motes; i++) o.motes.push({ x: Math.random(), y: Math.random(), vy: -.000012 - Math.random() * .00003, r: .5 + Math.random() * 1.5, a: .08 + Math.random() * .2, ph: Math.random() * TAU });
        }
        o.size = function () {
            o.DPR = Math.min(window.devicePixelRatio || 1, perf.tier === "low" ? 1.25 : 1.6);
            o.W = window.innerWidth; o.H = window.innerHeight;
            o.cv.width = Math.round(o.W * o.DPR); o.cv.height = Math.round(o.H * o.DPR);
            o.cv.style.width = o.W + "px"; o.cv.style.height = o.H + "px";
            o.ctx.setTransform(o.DPR, 0, 0, o.DPR, 0, 0);
            bakeNeb(); bakeBand(); bakeFar(); seed();
        };
        o.rebake = function () { bakeNeb(); bakeBand(); bakeFar(); bakeDeep(); };
        o.init = function () { bakeSprites(); bakeDeep(); o.size(); };
        o.draw = function (t, dt, gP, holeP) {
            var c2 = o.ctx, W = o.W, H = o.H;
            c2.clearRect(0, 0, W, H);
            if (o.neb) {
                c2.globalAlpha = .3 + .55 * smooth(.08, .4, p) * (1 - .5 * holeP);
                c2.drawImage(o.neb, Math.sin(t / 26000) * W * .03, Math.cos(t / 31000) * H * .03, W, H);
                c2.globalAlpha = 1;
            }
            if (o.band) {
                c2.globalAlpha = .95 * (1 - .55 * holeP);
                c2.drawImage(o.band, -o.par * .10 % W, -o.par * .05 % H, W, H);
                c2.globalAlpha = 1;
            }
            if (o.far) {
                c2.globalAlpha = .9 * (1 - .5 * holeP);
                var fx = (-o.par * .16) % W, fy = (-o.par * .08) % H;
                c2.drawImage(o.far, fx, fy, W, H);
                c2.drawImage(o.far, fx + W, fy, W, H);
                c2.drawImage(o.far, fx, fy + H, W, H);
                c2.globalAlpha = 1;
            }
            if (gP > .01 && o.gal) {
                var gs = Math.min(W, H) * (.42 + gP * .52);
                c2.save();
                c2.globalAlpha = gP;
                c2.translate(W * (W < 760 ? .5 : .74), H * .42);
                c2.scale(1, .58);
                c2.rotate(t * .00003 + p * 1.4);
                c2.drawImage(o.gal, -gs / 2, -gs / 2, gs, gs);
                c2.restore();
                c2.globalAlpha = 1;
            }
            c2.globalCompositeOperation = "lighter";
            for (var i = 0; i < o.stars.length; i++) {
                var s = o.stars[i];
                var x = (s.x * W + o.par * s.z * 46) % W; if (x < 0) x += W;
                var y = (s.y * H + o.par * s.z * 20) % H; if (y < 0) y += H;
                var tw = reduce ? .85 : .78 + Math.sin(t / 900 * s.tw + s.ph) * .22;
                var sz = s.r * 6 * (.7 + s.z);
                c2.globalAlpha = s.a * tw * (1 - .45 * holeP);
                c2.drawImage(o.sprites[s.sp], x - sz / 2, y - sz / 2, sz, sz);
            }
            c2.globalAlpha = 1;
            for (i = 0; i < o.motes.length; i++) {
                var m = o.motes[i];
                if (!reduce) { m.y += m.vy * dt; if (m.y < -.02) { m.y = 1.02; m.x = Math.random(); } }
                c2.fillStyle = rgba(P.star, m.a * (reduce ? .8 : .6 + Math.sin(t / 1300 + m.ph) * .4));
                c2.beginPath(); c2.arc(m.x * W, m.y * H, m.r, 0, TAU); c2.fill();
            }
            if (perf.meteors && !reduce && p < .55) {
                o.meteorIn -= dt;
                if (o.meteorIn <= 0) {
                    o.meteorIn = 7000 + Math.random() * 9000;
                    var l = Math.random() < .5;
                    o.meteors.push({ x: l ? -.05 : Math.random() * .9, y: Math.random() * .35, vx: (l ? 1 : -.7) * .00045, vy: .00028, life: 1 });
                }
                for (i = o.meteors.length - 1; i >= 0; i--) {
                    var mt = o.meteors[i];
                    mt.x += mt.vx * dt; mt.y += mt.vy * dt; mt.life -= dt / 1600;
                    if (mt.life <= 0 || mt.x > 1.1 || mt.x < -.15) { o.meteors.splice(i, 1); continue; }
                    var mx = mt.x * W, my = mt.y * H, tx = mx - mt.vx * 26000, ty = my - mt.vy * 26000;
                    var mg = c2.createLinearGradient(mx, my, tx, ty);
                    mg.addColorStop(0, rgba(P.star, .8 * mt.life)); mg.addColorStop(1, rgba(P.star, 0));
                    c2.strokeStyle = mg; c2.lineWidth = 1.3;
                    c2.beginPath(); c2.moveTo(mx, my); c2.lineTo(tx, ty); c2.stroke();
                }
            }
            if (holeP > .01 && o.hole && !bhOn) {
                var hs2 = Math.min(W, H) * (.5 + holeP * 1.05);
                c2.globalAlpha = holeP;
                c2.drawImage(o.hole, W * .5 - hs2 / 2, H * (W < 760 ? .7 : .66) - hs2 / 2, hs2, hs2);
                c2.globalAlpha = 1;
            }
            c2.globalCompositeOperation = "source-over";
        };
        o.init();
        return o;
    }

    /* ---------- WebGL: чёрная дыра ---------- */
    var VS = "attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.0,1.0);}";
    var FS = [
        "precision highp float;",
        "uniform vec2 uRes;uniform vec2 uCenter;uniform float uTime,uDist,uIncl,uYaw,uSteps,uJets,uGrain,uLight,uExposure;",
        "uniform vec3 uCold,uDust,uEmber,uRose,uStar;",
        "const float RIN=3.0;const float ROUT=13.0;const int MAXS=160;",
        "float h21(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453123);}",
        "float h31(vec3 q){return fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453123);}",
        "float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.0-2.0*f);",
        " float a=h21(i),b=h21(i+vec2(1.0,0.0)),c=h21(i+vec2(0.0,1.0)),d=h21(i+vec2(1.0,1.0));",
        " return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}",
        "float fbm(vec2 q){float s=0.0,a=0.5;for(int i=0;i<3;i++){s+=a*vn(q);q*=2.03;a*=0.5;}return s;}",
        "vec3 stars(vec3 d){vec3 c=vec3(0.0);",
        " for(int k=0;k<3;k++){float sc=70.0+float(k)*110.0;vec3 q=d*sc;vec3 id=floor(q);vec3 f=fract(q)-0.5;",
        "  float hh=h31(id+float(k)*17.0);",
        "  if(hh>0.86){vec3 off=vec3(h31(id+1.7),h31(id+3.3),h31(id+5.9))-0.5;vec2 df=f.xy-off.xy*0.7;",
        "   float dd=length(f-off*0.7);",
        "   float core=smoothstep(0.10,0.0,dd);core=core*core*core;",
        "   float halo=smoothstep(0.42,0.0,dd)*0.10;",
        "   float sp=(exp(-abs(df.x)*46.0)+exp(-abs(df.y)*46.0))*smoothstep(0.30,0.0,dd)*0.10;",
        "   float tw=0.78+0.22*sin(uTime*(0.6+hh*2.0)+hh*40.0);",
        "   vec3 tint=mix(uCold,uStar,h31(id+9.1));",
        "   tint=mix(tint,uEmber,step(0.93,h31(id+3.7))*0.6);",
        "   c+=tint*(core+halo+sp)*tw*(0.5+1.4*(hh-0.86)/0.14);}}",
        " return c*(1.0-0.35*uLight);}",
        "vec3 neb(vec3 d){float n=fbm(d.xy*2.2+vec2(d.z*1.7,0.0));float m=fbm(d.zy*3.1+vec2(4.0,d.x*2.0));",
        " vec3 c=mix(uDust,uCold,n)*n*0.15+uRose*m*m*0.06;",
        " vec3 ax=normalize(vec3(0.32,0.86,0.24));float bd=dot(d,ax);",
        " float band=exp(-bd*bd*22.0);",
        " float cl=fbm(d.xz*4.0+vec2(d.y*3.0,1.7));",
        " float dust=1.0-0.65*smoothstep(0.35,0.75,fbm(d.xy*6.0+3.0));",
        " c+=mix(uStar,uCold,0.35)*band*(0.10+0.22*cl)*dust;",
        " vec3 cd=normalize(vec3(0.55,0.25,0.60));float cc=dot(d,cd);",
        " c+=uEmber*band*exp(-cc*cc*6.0)*0.05;",
        " return c*(1.0+uLight*0.7);}",
        "vec3 aces(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0);}",
        "void main(){",
        " vec2 frag=gl_FragCoord.xy;vec2 uv=(frag-uRes*uCenter)/uRes.y;vec2 suv=frag/uRes;",
        " float ci=cos(uIncl),si=sin(uIncl);",
        " vec3 ro=vec3(sin(uYaw)*ci,si,cos(uYaw)*ci)*uDist;",
        " vec3 fwd=normalize(-ro);vec3 rgt=normalize(cross(vec3(0.0,1.0,0.0),fwd));vec3 up=cross(fwd,rgt);",
        " vec3 rd=normalize(fwd*1.7+rgt*uv.x+up*uv.y);",
        " vec3 pos=ro,vel=rd;vec3 hv=cross(pos,vel);float h2=dot(hv,hv);float b=sqrt(h2);",
        " float rmin=1e9;bool cap=false;vec3 col=vec3(0.0);float trans=1.0;",
        " for(int i=0;i<MAXS;i++){",
        "  if(float(i)>=uSteps)break;",
        "  float r=length(pos);rmin=min(rmin,r);",
        "  if(r<1.0){cap=true;break;}",
        "  if(r>34.0&&dot(pos,vel)>0.0)break;",
        "  float dt=clamp(r*0.11,0.02,1.1)*mix(0.42,1.0,smoothstep(1.45,3.2,r));",
        "  vec3 acc=-1.5*h2*pos/(r*r*r*r*r);",
        "  vec3 nv=vel+acc*dt;vec3 np=pos+nv*dt;",
        "  if(pos.y*np.y<0.0){",
        "   float t=pos.y/(pos.y-np.y);vec3 cp=mix(pos,np,t);float rr=length(cp.xz);",
        "   if(rr>RIN&&rr<ROUT){",
        "    float tt=clamp((rr-RIN)/(ROUT-RIN),0.0,1.0);",
        "    vec3 dc=mix(vec3(1.0,0.97,0.92),uEmber,smoothstep(0.0,0.30,tt));",
        "    dc=mix(dc,uRose*0.85+vec3(0.18,0.03,0.0),smoothstep(0.30,1.0,tt));",
        "    float ang=atan(cp.z,cp.x);float om=1.0/pow(rr,1.5);",
        "    float n=fbm(vec2((ang+uTime*om*2.6)*2.4,rr*0.85));",
        "    float bands=0.45+0.95*n;",
        "    float beta=sqrt(0.5/rr);vec3 vv=normalize(cross(vec3(0.0,1.0,0.0),cp))*beta;",
        "    float gam=1.0/sqrt(max(1e-4,1.0-beta*beta));",
        "    float dop=1.0/(gam*(1.0-dot(vv,normalize(-nv))));",
        "    float beam=pow(clamp(dop,0.35,3.2),3.0);",
        "    float grav=sqrt(max(0.0,1.0-1.0/rr));",
        "    dc=mix(dc,dc*vec3(0.72,0.86,1.45),clamp((dop-1.0)*1.1,0.0,1.0));",
        "    dc=mix(dc,dc*vec3(1.45,0.74,0.46),clamp((1.0-dop)*1.3,0.0,1.0));",
        "    float prof=pow(1.0-tt,1.5)*1.6+0.12;",
        "    float edge=smoothstep(RIN,RIN+0.5,rr)*(1.0-smoothstep(ROUT-3.0,ROUT,rr));",
        "    float em=prof*bands*beam*grav*edge;",
        "    col+=trans*dc*em*1.35;trans*=1.0-clamp(em*0.55,0.0,0.8);}}",
        "  vel=nv;pos=np;}",
        " if(!cap){vec3 d=normalize(vel);col+=trans*(stars(d)+neb(d));}",
        " float dr=(rmin-1.5)/0.075;col+=mix(uStar,uEmber,0.35)*exp(-dr*dr)*0.55;",
        " float bc=2.598;float halo=exp(-abs(b-bc)*1.6)*0.35+exp(-max(0.0,b-bc)*0.30)*0.10;",
        " col+=mix(uEmber,uRose,0.4)*halo*(0.6+0.4*sin(uTime*0.4));",
        " if(uJets>0.5){float jx=abs(uv.x),jy=abs(uv.y);",
        "  float jet=exp(-jx*jx*140.0)*smoothstep(0.03,0.35,jy)*exp(-jy*1.35);",
        "  col+=mix(uCold,uDust,0.45)*jet*0.30;}",
        " col=aces(col*uExposure);col=pow(col,vec3(1.0/2.2));",
        " float dv=length(suv-0.5)*1.35;col*=clamp(1.0-0.35*dv*dv,0.0,1.0);",
        " col+=(h21(frag+fract(uTime))-0.5)*uGrain;",
        " gl_FragColor=vec4(col,1.0);}"
    ].join("\n");

    function lose(gl) { var e = gl.getExtension("WEBGL_lose_context"); if (e) try { e.loseContext(); } catch (x) { } }
    function initBH() {
        if (!finale) return false;
        var cv = document.createElement("canvas");
        cv.className = "hm-bh"; cv.setAttribute("aria-hidden", "true");
        var opts = { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: false, failIfMajorPerformanceCaveat: true };
        var gl = null;
        try { gl = cv.getContext("webgl", opts) || cv.getContext("experimental-webgl", opts); } catch (e) { gl = null; }
        if (!gl) return false;
        var hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
        if (!hp || !hp.precision) { lose(gl); return false; }
        var dbg = gl.getExtension("WEBGL_debug_renderer_info");
        if (dbg) {
            var rs = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "");
            if (/SwiftShader|llvmpipe|Software|Basic Render/i.test(rs)) { lose(gl); return false; }
        }
        function sh(type, src) {
            var s = gl.createShader(type);
            gl.shaderSource(s, src); gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; }
            return s;
        }
        var v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
        if (!v || !f) { lose(gl); return false; }
        var pr = gl.createProgram();
        gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
        gl.deleteShader(v); gl.deleteShader(f);
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl.deleteProgram(pr); lose(gl); return false; }
        var buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        var loc = gl.getAttribLocation(pr, "aPos");
        gl.useProgram(pr);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        var U = {};
        ["uRes", "uCenter", "uTime", "uDist", "uIncl", "uYaw", "uSteps", "uJets", "uGrain", "uLight", "uExposure", "uCold", "uDust", "uEmber", "uRose", "uStar"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
        document.body.appendChild(cv);
        var o = { cv: cv, gl: gl, pr: pr, buf: buf, U: U, W: 0, H: 0, t0: performance.now(), lost: false };
        o.colors = function () {
            gl.useProgram(pr);
            gl.uniform3fv(U.uCold, gl3(P.cold)); gl.uniform3fv(U.uDust, gl3(P.dust));
            gl.uniform3fv(U.uEmber, gl3(P.ember)); gl.uniform3fv(U.uRose, gl3(P.rose));
            gl.uniform3fv(U.uStar, gl3(P.star));
            gl.uniform1f(U.uLight, P.light);
        };
        o.size = function () {
            var W = window.innerWidth, H = window.innerHeight;
            var w = Math.min(Math.round(W * perf.scale), perf.cap), h = Math.round(w * (H / Math.max(1, W)));
            o.W = Math.max(2, w); o.H = Math.max(2, h);
            cv.width = o.W; cv.height = o.H;
            cv.style.width = W + "px"; cv.style.height = H + "px";
            gl.viewport(0, 0, o.W, o.H);
            gl.useProgram(pr);
            gl.uniform2f(U.uRes, o.W, o.H);
            gl.uniform2f(U.uCenter, .5, W < 760 ? .30 : .34);
        };
        o.render = function (t) {
            if (o.lost) return;
            gl.useProgram(pr);
            var approach = smooth(.70, .96, p);
            gl.uniform1f(U.uTime, (t - o.t0) / 1000);
            gl.uniform1f(U.uDist, 15.5 - approach * 7.4);
            gl.uniform1f(U.uIncl, .235 - approach * .115 + ptr.y * .045);
            gl.uniform1f(U.uYaw, (t - o.t0) * .000035 + ptr.x * .16);
            gl.uniform1f(U.uSteps, perf.steps);
            gl.uniform1f(U.uJets, perf.jets);
            gl.uniform1f(U.uGrain, perf.grain);
            gl.uniform1f(U.uExposure, P.light ? .92 : 1.12);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
        cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); o.lost = true; disableBH(); }, false);
        cv.addEventListener("webglcontextrestored", function () { o.lost = false; }, false);
        o.colors(); o.size();
        return o;
    }
    function disableBH() {
        bhOn = false; bhMode = "2d";
        if (BH) BH.cv.style.opacity = "0";
        if (starCv) starCv.style.opacity = "1";
        paintMode(); kick();
    }
    function enableBH() { bhOn = true; bhMode = "webgl"; paintMode(); kick(); }

    /* ---------- адаптация по FPS ---------- */
    function monitor(dt) {
        if (!bhOn || reduce) return;
        fps.n++; fps.sum += dt;
        if (fps.cool > 0) fps.cool -= dt;
        if (fps.n < 40) return;
        var avg = fps.sum / fps.n; fps.n = 0; fps.sum = 0;
        if (fps.cool > 0) return;
        if (avg > 28) {
            fps.down++;
            if (perf.scale > .36 || perf.steps > 44) {
                perf.scale = Math.max(.34, perf.scale * .78);
                perf.steps = Math.max(40, Math.round(perf.steps * .74));
                perf.jets = 0; perf.grain = 0;
                if (BH) BH.size();
                paintMode();
            } else if (fps.down >= 3 || avg > 44) { disableBH(); }
            fps.cool = 1800;
        } else if (avg < 13 && perf.scale < (perf.tier === "high" ? .8 : perf.tier === "mid" ? .62 : .45)) {
            perf.scale = Math.min(perf.tier === "high" ? .8 : perf.tier === "mid" ? .62 : .45, perf.scale * 1.15);
            if (BH) BH.size();
            paintMode(); fps.cool = 2600;
        }
    }

    /* ---------- прокрутка, показания, видимость ---------- */
    function readout() {
        if (depthEl) depthEl.textContent = Math.round(p * 100) + "%";
        if (stageEl) stageEl.textContent =
            p < .16 ? "сектор 00 · тишина" :
                p < .40 ? "сектор 01 · млечный пояс" :
                    p < .66 ? "сектор 02 · спираль" :
                        p < .86 ? "сектор 03 · дрейф" : "сектор 04 · горизонт";
        if (coordEl) {
            var ra = p * 24, hh = Math.floor(ra), mm = Math.floor((ra - hh) * 60), dec = Math.round(p * 90 - 45);
            coordEl.textContent = "условные координаты · " + (hh < 10 ? "0" : "") + hh + "h " + (mm < 10 ? "0" : "") + mm + "m · " + (dec >= 0 ? "+" : "−") + (Math.abs(dec) < 10 ? "0" : "") + Math.abs(dec) + "°";
        }
    }
    function layers() {
        qP = smooth(.70, .93, p);
        var bhVis = bhOn && inFinale && qP > .01;
        if (BH) BH.cv.style.opacity = bhVis ? String(Math.min(1, qP * 1.25)) : "0";
        if (starCv) starCv.style.opacity = bhVis && qP > .86 ? "0" : "1";
    }
    function needStar() { return !hidden && S && !(bhOn && inFinale && qP > .86); }
    function needBH() { return !hidden && bhOn && BH && !BH.lost && inFinale && qP > .01; }
    function frame(now) {
        if (!running) { raf = null; return; }
        if (!needStar() && !needBH()) { running = false; raf = null; last = 0; return; }
        raf = requestAnimationFrame(frame);
        var dt = last ? Math.min(64, now - last) : 16;
        last = now;
        ptr.x += (ptr.tx - ptr.x) * .06; ptr.y += (ptr.ty - ptr.y) * .06;
        var gP = smooth(.26, .44, p) * (1 - smooth(.60, .76, p));
        if (needStar()) {
            starAcc += dt;
            var step = perf.fpsCap ? 1000 / perf.fpsCap : 0;
            if (!step || starAcc >= step) { S.draw(now, step ? starAcc : dt, gP, qP); starAcc = 0; }
        }
        if (needBH()) {
            bhAcc += dt;
            var bstep = perf.fpsCap ? 1000 / perf.fpsCap : 0;
            if (!bstep || bhAcc >= bstep) { BH.render(now); monitor(bstep ? bhAcc : dt); bhAcc = 0; }
        }
    }
    function kick() {
        if (running || reduce) return;
        if (!needStar() && !needBH()) return;
        running = true; last = 0; raf = requestAnimationFrame(frame);
    }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = null; last = 0; }
    function staticFrame() {
        var gP = smooth(.26, .44, p) * (1 - smooth(.60, .76, p));
        if (S) S.draw(performance.now(), 16, gP, qP);
        if (bhOn && BH && !BH.lost && inFinale && qP > .01) BH.render(performance.now());
    }
    var stick = false;
    function onScroll() {
        if (stick) return;
        stick = true;
        requestAnimationFrame(function () {
            stick = false;
            var h = document.documentElement.scrollHeight - window.innerHeight;
            p = h > 0 ? Math.max(0, Math.min(1, window.scrollY / h)) : 0;
            if (S) S.par = window.scrollY * .02;
            if (mark && !reduce) mark.style.transform = "translate3d(0," + (window.scrollY * .12).toFixed(1) + "px,0) rotate(" + (window.scrollY * .02).toFixed(2) + "deg)";
            readout(); layers();
            if (reduce) staticFrame(); else kick();
        });
    }
    function hueShift() {
        var secs = document.querySelectorAll("[data-hue]");
        if (!secs.length || !("IntersectionObserver" in window)) return;
        var io = new IntersectionObserver(function (es) {
            es.forEach(function (en) { if (en.isIntersecting) root.style.setProperty("--hue", en.target.getAttribute("data-hue")); });
        }, { rootMargin: "-45% 0px -45% 0px" });
        Array.prototype.forEach.call(secs, function (s) { io.observe(s); });
    }
    function revealAll() { Array.prototype.forEach.call(document.querySelectorAll(".reveal"), function (n) { n.classList.add("is-in"); }); }

    /* ---------- старт ---------- */
    ready.then(function () {
        readPal(); guessTier();
        if (MK && MK.reveal) MK.reveal(document); else revealAll();
        hueShift();
        var depthBox = document.querySelector(".hm-depth");
        if (depthBox) { modeEl = document.createElement("span"); modeEl.className = "hm-mode"; depthBox.appendChild(modeEl); }
        S = starLayer();
        BH = initBH();
        if (BH) enableBH(); else { bhMode = reduce ? "static" : "2d"; paintMode(); }
        if (finale && "IntersectionObserver" in window) {
            new IntersectionObserver(function (es) {
                inFinale = es[0].isIntersecting; layers();
                if (inFinale) kick(); else if (!needStar()) stop();
            }, { threshold: 0 }).observe(finale);
        } else inFinale = true;
        window.addEventListener("scroll", onScroll, { passive: true });
        var rt = null;
        window.addEventListener("resize", function () {
            clearTimeout(rt);
            rt = setTimeout(function () {
                if (S) S.size();
                if (BH && !BH.lost) BH.size();
                layers();
                if (reduce) staticFrame(); else kick();
            }, 150);
        });
        document.addEventListener("visibilitychange", function () {
            hidden = document.hidden;
            if (hidden) stop(); else kick();
        });
        window.addEventListener("pagehide", stop);
        if (!reduce) {
            window.addEventListener("pointermove", function (e) {
                if (e.pointerType === "touch") return;
                ptr.tx = (e.clientX / window.innerWidth - .5) * 2;
                ptr.ty = (e.clientY / window.innerHeight - .5) * 2;
            }, { passive: true });
        }
        new MutationObserver(function () {
            readPal();
            if (S) S.rebake();
            if (BH && !BH.lost) BH.colors();
            if (reduce) staticFrame();
        }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
        onScroll(); layers(); paintMode();
        if (reduce) staticFrame(); else kick();
    });
})();