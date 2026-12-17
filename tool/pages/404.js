/* tool/pages/404.js — пульсар у страницы 404.
WebGL: объёмный марш по двум релятивистским лучам наклонённой магнитной оси, доплеровское усиление,
полярные шапки, экваториальный ветер, направляющие; bloom (bright-pass → separable blur → composite),
хроматическая аберрация, анаморфная полоса, зерно, виньетка, засветка при наведении луча.
Один rAF, адаптация разрешения по FPS, стоп вне вида и в скрытой вкладке, 2D-фолбек без WebGL. */
(function () {
    "use strict";
    if (window.PSR_404) return;
    window.PSR_404 = true;
    var MK = window.MK || null;
    var root = document.documentElement, body = document.body;
    var reduced = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    var TAU = Math.PI * 2, D2R = Math.PI / 180;
    var $ = function (id) { return document.getElementById(id); };
    var each = function (l, f) { Array.prototype.forEach.call(l || [], f); };
    var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    var BASE = (MK && MK.base) || "/";
    var canvas = $("psrSky"), stage = $("psrStage");
    var S, DEF = { p: 1.2, a: 34, b: 9, l: 1.6, g: 90, e: 1.05, w: 55, y: 0, q: "auto", h: "ice", guides: false, sound: true };
    var PAL = {
        ice: { core: "#BFE9FF", beam: "#4DA3FF", mag: "#B98CFF", hot: "#FF5FA2" },
        cyan: { core: "#D6FFF6", beam: "#2FD8C0", mag: "#59A6FF", hot: "#FF7ACB" },
        violet: { core: "#EDE2FF", beam: "#9A6BFF", mag: "#FF5FA2", hot: "#FFB020" },
        ember: { core: "#FFF0D6", beam: "#FFA23D", mag: "#FF5FA2", hot: "#FFE066" }
    };
    var phase = 0, flash = 0, pulses = 0, align = 0, lastAlign = 0;
    var cam = { yaw: 0, pitch: .2, dist: 13, tyaw: 0, tpitch: .2, tdist: 13 };
    var running = false, raf = null, last = 0, visible = true, inView = true, dragging = false;
    var R = null, mode = "webgl", shotWant = false;
    var fps = { n: 0, sum: 0, cool: 0 };
    var quality = { scale: .85, steps: 72, cap: 1500, bloom: true };
    var center = { x: .62, y: .48, tx: .62, ty: .48 };
    var audio = null, audioReady = false, lastPulse = 0;

    /* ---------- состояние ---------- */
    function load() {
        var s = {}; Object.keys(DEF).forEach(function (k) { s[k] = DEF[k]; });
        try { var raw = localStorage.getItem("nb-404-psr"); if (raw) { var o = JSON.parse(raw); Object.keys(DEF).forEach(function (k) { if (o[k] != null) s[k] = o[k]; }); } } catch (e) { }
        s.p = clamp(+s.p || 1.2, .05, 3); s.a = clamp(+s.a || 0, 0, 90); s.b = clamp(+s.b || 9, 2, 30);
        s.l = clamp(+s.l || 1.6, .6, 2.4); s.g = clamp(+s.g || 0, 0, 160); s.e = clamp(+s.e || 1.05, .4, 2);
        s.w = clamp(+s.w || 0, 0, 100); s.y = clamp(+s.y || 0, -180, 180);
        if (["auto", "high", "mid", "low"].indexOf(s.q) < 0) s.q = "auto";
        if (!PAL[s.h]) s.h = "ice";
        s.guides = !!s.guides; s.sound = !!s.sound;
        return s;
    }
    function save() { try { localStorage.setItem("nb-404-psr", JSON.stringify(S)); } catch (e) { } }
    function pal() { return PAL[S.h] || PAL.ice; }
    function rgbv(h) { h = String(h).replace("#", ""); var n = parseInt(h, 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }
    function rgba(h, a) { h = String(h).replace("#", ""); var n = parseInt(h, 16); return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + clamp(a, 0, 1).toFixed(3) + ")"; }
    function applyQuality() {
        var t = S.q;
        if (t === "high") { quality.scale = .9; quality.steps = 88; quality.cap = 1700; quality.bloom = true; }
        else if (t === "mid") { quality.scale = .66; quality.steps = 56; quality.cap = 1300; quality.bloom = true; }
        else if (t === "low") { quality.scale = .46; quality.steps = 32; quality.cap = 1000; quality.bloom = false; }
        else { quality.scale = .8; quality.steps = 68; quality.cap = 1450; quality.bloom = true; }
    }

    /* ---------- шейдеры ---------- */
    var VS = "attribute vec2 aPos;void main(){gl_Position=vec4(aPos,0.0,1.0);}";
    var SCENE = [
        "precision highp float;",
        "uniform vec2 uRes,uCenter;uniform float uTime,uPhase,uAlpha,uBeam,uLen,uWind,uGuides,uRLC,uRoll,uDist,uYaw,uPitch,uFlash,uSteps;",
        "uniform vec3 uCore,uBeamCol,uMagCol,uHot;const int MAXS=96;",
        "float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}",
        "float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.0-2.0*f);float a=h21(i),b=h21(i+vec2(1.0,0.0)),c=h21(i+vec2(0.0,1.0)),d=h21(i+vec2(1.0,1.0));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}",
        "float fbm(vec2 q){float s=0.0,a=0.5;for(int i=0;i<3;i++){s+=a*vn(q);q*=2.03;a*=0.5;}return s;}",
        "float span(vec3 ro,vec3 rd,float R,float w){float b=dot(ro,rd),c=dot(ro,ro)-R*R,d=b*b-c;if(d<0.0)return -1.0;float s=sqrt(d);return w<0.5?-b-s:-b+s;}",
        "void main(){",
        " vec2 frag=gl_FragCoord.xy;vec2 uv=(frag-uRes*uCenter)/uRes.y;",
        " float cy=cos(uYaw),sy=sin(uYaw),cp=cos(uPitch),sp=sin(uPitch);",
        " vec3 ro=vec3(sy*cp,sp,cy*cp)*uDist;vec3 fw=normalize(-ro);",
        " vec3 rt=normalize(cross(vec3(0.0,1.0,0.0),fw));vec3 up=cross(fw,rt);",
        " float cr=cos(uRoll),sr=sin(uRoll);vec3 rt2=rt*cr+up*sr,up2=up*cr-rt*sr;",
        " vec3 rd=normalize(fw*1.55+rt2*uv.x+up2*uv.y);",
        " float sa=sin(uAlpha),ca=cos(uAlpha);vec3 m=vec3(sa*cos(uPhase),ca,sa*sin(uPhase));",
        " float tS=span(ro,rd,1.0,0.0),tF=span(ro,rd,1.0,1.0);bool hit=(tF>0.0&&tS>0.0);",
        " float RB=max(uLen*7.0+3.0,uRLC+2.5);float t0=span(ro,rd,RB,0.0),t1=span(ro,rd,RB,1.0);",
        " vec3 col=vec3(0.0);float trans=1.0;",
        " if(t1>0.0){float a0=max(t0,0.0),a1=t1;if(hit)a1=min(a1,tS);",
        "  if(a1>a0){float N=uSteps,dt=(a1-a0)/N,jit=h21(frag+fract(uTime))*dt;",
        "   for(int i=0;i<MAXS;i++){if(float(i)>=N)break;",
        "    float t=a0+float(i)*dt+jit;vec3 p=ro+rd*t;float r=length(p);vec3 n=p/max(r,0.0001);",
        "    for(int k=0;k<2;k++){",
        "     vec3 ax=m*(k==0?1.0:-1.0);float ct=dot(n,ax);",
        "     float cA=cos(uBeam*(0.55+0.8*smoothstep(1.0,6.0,r)));",
        "     if(ct>cA){float ang=(ct-cA)/max(0.0001,1.0-cA);float prof=ang*ang*(0.6+0.8*ang);",
        "      vec3 e1=normalize(cross(ax,vec3(0.0,1.0,0.001)));vec3 e2=cross(ax,e1);",
        "      float phi=atan(dot(p,e2),dot(p,e1));",
        "      float st=fbm(vec2(phi*2.4+r*0.4,r*1.7-uTime*5.0));",
        "      float den=prof*(0.35+1.25*st)*exp(-(r-1.0)/max(0.6,uLen*4.5))*smoothstep(1.0,1.45,r);",
        "      if(den>0.0005){float dop=1.0/max(0.28,1.0-dot(ax*0.72,-rd));float bo=clamp(dop*dop,0.15,9.0);",
        "       vec3 c=mix(uCore,uBeamCol,smoothstep(1.4,6.5,r));c=mix(c,uMagCol,smoothstep(6.0,14.0,r)*0.55);",
        "       c=mix(c,vec3(1.0),clamp((bo-1.0)*0.16,0.0,0.7));",
        "       col+=trans*c*den*bo*dt*0.85;trans*=exp(-den*dt*0.05);}}}",
        "    if(uWind>0.001){float eq=exp(-abs(p.y)*1.1)*smoothstep(1.3,2.2,r)*exp(-(r-2.0)/7.0);",
        "     if(eq>0.001){float sw=fbm(vec2(atan(p.z,p.x)*3.0-uTime*1.1,r*1.4));",
        "      col+=trans*mix(uMagCol,uHot,sw*0.6)*eq*(0.25+0.9*sw)*uWind*0.5*dt*0.5;}}",
        "    if(uGuides>0.5){float ad=length(p.xz);",
        "     if(ad<0.03)col+=vec3(0.35,1.0,0.45)*dt*0.3;",
        "     if(length(cross(p,m))<0.03)col+=vec3(1.0,0.72,0.2)*dt*0.3;",
        "     if(abs(ad-uRLC)<0.05&&abs(p.y)<uRLC*0.9)col+=vec3(0.35,0.8,1.0)*dt*0.45;}}}}",
        " if(hit){vec3 p=ro+rd*tS;vec3 n=normalize(p);float li=pow(clamp(dot(n,-rd),0.0,1.0),0.45);",
        "  vec3 b=mix(uCore,vec3(1.0),0.55)*li*3.2;float cap=max(dot(n,m),dot(n,-m));",
        "  b+=vec3(1.0)*pow(clamp(cap,0.0,1.0),24.0)*6.0;b+=uBeamCol*pow(1.0-li,2.0)*1.6;col+=trans*b;}",
        " gl_FragColor=vec4(clamp(col*uFlash*0.25,0.0,1.0),1.0);}"
    ].join("\n");
    var BRIGHT = [
        "precision mediump float;uniform sampler2D uT;uniform vec2 uRes;varying vec2 vUv;",
        "void main(){vec3 c=texture2D(uT,vUv).rgb;float l=dot(c,vec3(0.2126,0.7152,0.0722));",
        " float k=smoothstep(0.26,0.52,l);gl_FragColor=vec4(c*k,1.0);}"
    ].join("\n");
    var BLUR = [
        "precision mediump float;uniform sampler2D uT;uniform vec2 uDir;varying vec2 vUv;",
        "void main(){vec3 s=texture2D(uT,vUv).rgb*0.227027;",
        " s+=(texture2D(uT,vUv+uDir*1.3846).rgb+texture2D(uT,vUv-uDir*1.3846).rgb)*0.316216;",
        " s+=(texture2D(uT,vUv+uDir*3.2308).rgb+texture2D(uT,vUv-uDir*3.2308).rgb)*0.070270;",
        " gl_FragColor=vec4(s,1.0);}"
    ].join("\n");
    var COMP = [
        "precision highp float;uniform sampler2D uScene,uBloom;uniform vec2 uRes;",
        "uniform float uExpo,uAmt,uTime,uStreak,uBloomOn;varying vec2 vUv;",
        "float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}",
        "vec3 aces(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0);}",
        "void main(){vec2 d=vUv-0.5;float ab=0.0016+dot(d,d)*0.006;",
        " vec3 sc;sc.r=texture2D(uScene,vUv+d*ab).r;sc.g=texture2D(uScene,vUv).g;sc.b=texture2D(uScene,vUv-d*ab).b;sc*=4.0;",
        " vec3 bl=texture2D(uBloom,vUv).rgb*4.0*uBloomOn;vec3 st=vec3(0.0);",
        " for(int i=-6;i<=6;i++){st+=texture2D(uBloom,vUv+vec2(float(i)*0.012,0.0)).rgb;}",
        " st=st/13.0*4.0*uBloomOn;",
        " vec3 col=sc+bl*uAmt+st*uStreak*vec3(0.55,0.82,1.25);",
        " col=aces(col*uExpo);col=pow(col,vec3(1.0/2.2));",
        " col*=clamp(1.0-0.42*dot(d,d)*1.7,0.0,1.0);",
        " col+=(h21(gl_FragCoord.xy+fract(uTime))-0.5)*0.022;",
        " gl_FragColor=vec4(col,1.0);}"
    ].join("\n");
    var VSQ = "attribute vec2 aPos;varying vec2 vUv;void main(){vUv=aPos*0.5+0.5;gl_Position=vec4(aPos,0.0,1.0);}";

    /* ---------- WebGL ---------- */
    function makeGL() {
        var opts = { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: false, failIfMajorPerformanceCaveat: true };
        var gl = null;
        try { gl = canvas.getContext("webgl", opts) || canvas.getContext("experimental-webgl", opts); } catch (e) { gl = null; }
        if (!gl) return null;
        var hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
        if (!hp || !hp.precision) return null;
        var dbg = gl.getExtension("WEBGL_debug_renderer_info");
        if (dbg && /SwiftShader|llvmpipe|Software|Basic Render/i.test(String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || ""))) return null;
        function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; } return s; }
        function prog(vs, fs) {
            var v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
            if (!v || !f) return null;
            var p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
            gl.deleteShader(v); gl.deleteShader(f);
            if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl.deleteProgram(p); return null; }
            return p;
        }
        var pScene = prog(VS, SCENE), pBright = prog(VSQ, BRIGHT), pBlur = prog(VSQ, BLUR), pComp = prog(VSQ, COMP);
        if (!pScene || !pComp) return null;
        var bloomOK = !!(pBright && pBlur);
        var buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
        function bind(p) { gl.useProgram(p); var l = gl.getAttribLocation(p, "aPos"); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); }
        function U(p, names) { var o = {}; names.forEach(function (n) { o[n] = gl.getUniformLocation(p, n); }); return o; }
        var uS = U(pScene, ["uRes", "uCenter", "uTime", "uPhase", "uAlpha", "uBeam", "uLen", "uWind", "uGuides", "uRLC", "uRoll", "uDist", "uYaw", "uPitch", "uFlash", "uSteps", "uCore", "uBeamCol", "uMagCol", "uHot"]);
        var uC = U(pComp, ["uScene", "uBloom", "uRes", "uExpo", "uAmt", "uTime", "uStreak", "uBloomOn"]);
        var uB = bloomOK ? U(pBright, ["uT", "uRes"]) : null, uL = bloomOK ? U(pBlur, ["uT", "uDir"]) : null;
        function tex(w, h) {
            var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            return t;
        }
        function fbo(t, w, h) { var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); return ok ? f : null; }
        var W = 2, H = 2, BW = 2, BH = 2, tS = null, fS = null, tA = null, fA = null, tB = null, fB = null;
        var o = { gl: gl, lost: false, t0: performance.now() };
        o.size = function () {
            var vw = window.innerWidth, vh = window.innerHeight;
            var w = Math.max(2, Math.min(Math.round(vw * quality.scale), quality.cap));
            var h = Math.max(2, Math.round(w * (vh / Math.max(1, vw))));
            W = w; H = h; BW = Math.max(2, Math.round(w / 3)); BH = Math.max(2, Math.round(h / 3));
            canvas.width = w; canvas.height = h; canvas.style.width = vw + "px"; canvas.style.height = vh + "px";
            [tS, tA, tB].forEach(function (t) { if (t) gl.deleteTexture(t); });
            [fS, fA, fB].forEach(function (f) { if (f) gl.deleteFramebuffer(f); });
            tS = tex(W, H); fS = fbo(tS, W, H);
            tA = tex(BW, BH); fA = fbo(tA, BW, BH);
            tB = tex(BW, BH); fB = fbo(tB, BW, BH);
            bloomOK = !!(pBright && pBlur && fS && fA && fB);
            o.bloom = bloomOK;
        };
        o.render = function (now) {
            if (o.lost) return;
            var P = pal(), t = (now - o.t0) / 1000;
            var rlc = clamp(2.2 + S.p * 2.6, 2.2, 11);
            bind(pScene);
            gl.uniform2f(uS.uRes, W, H); gl.uniform2f(uS.uCenter, center.x, 1 - center.y);
            gl.uniform1f(uS.uTime, t); gl.uniform1f(uS.uPhase, phase);
            gl.uniform1f(uS.uAlpha, S.a * D2R); gl.uniform1f(uS.uBeam, S.b * D2R);
            gl.uniform1f(uS.uLen, S.l); gl.uniform1f(uS.uWind, S.w / 100);
            gl.uniform1f(uS.uGuides, S.guides ? 1 : 0); gl.uniform1f(uS.uRLC, rlc);
            gl.uniform1f(uS.uRoll, -.42); gl.uniform1f(uS.uDist, cam.dist);
            gl.uniform1f(uS.uYaw, cam.yaw + S.y * D2R); gl.uniform1f(uS.uPitch, cam.pitch);
            gl.uniform1f(uS.uFlash, 1 + flash * .55); gl.uniform1f(uS.uSteps, quality.steps);
            gl.uniform3fv(uS.uCore, rgbv(P.core)); gl.uniform3fv(uS.uBeamCol, rgbv(P.beam));
            gl.uniform3fv(uS.uMagCol, rgbv(P.mag)); gl.uniform3fv(uS.uHot, rgbv(P.hot));
            var useBloom = bloomOK && quality.bloom;
            gl.bindFramebuffer(gl.FRAMEBUFFER, useBloom ? fS : null);
            gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3);
            if (useBloom) {
                bind(pBright); gl.bindFramebuffer(gl.FRAMEBUFFER, fA); gl.viewport(0, 0, BW, BH);
                gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tS); gl.uniform1i(uB.uT, 0);
                gl.uniform2f(uB.uRes, BW, BH); gl.drawArrays(gl.TRIANGLES, 0, 3);
                bind(pBlur); gl.uniform1i(uL.uT, 0);
                for (var i = 0; i < 2; i++) {
                    var r = 1 + i * 1.9;
                    gl.bindFramebuffer(gl.FRAMEBUFFER, fB); gl.bindTexture(gl.TEXTURE_2D, tA);
                    gl.uniform2f(uL.uDir, r / BW, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
                    gl.bindFramebuffer(gl.FRAMEBUFFER, fA); gl.bindTexture(gl.TEXTURE_2D, tB);
                    gl.uniform2f(uL.uDir, 0, r / BH); gl.drawArrays(gl.TRIANGLES, 0, 3);
                }
            }
            bind(pComp); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
            gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tS); gl.uniform1i(uC.uScene, 0);
            gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, useBloom ? tA : tS); gl.uniform1i(uC.uBloom, 1);
            gl.uniform2f(uC.uRes, W, H); gl.uniform1f(uC.uExpo, S.e);
            gl.uniform1f(uC.uAmt, S.g / 100); gl.uniform1f(uC.uTime, t);
            gl.uniform1f(uC.uStreak, (S.g / 100) * .34); gl.uniform1f(uC.uBloomOn, useBloom ? 1 : 0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            gl.activeTexture(gl.TEXTURE0);
        };
        o.size();
        canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); o.lost = true; toFallback(); }, false);
        return o;
    }

    /* ---------- 2D-фолбек ---------- */
    function make2D() {
        var c2 = canvas.getContext("2d");
        if (!c2) return null;
        var W = 0, H = 0, DPR = 1, sparks = [];
        var o = { t0: performance.now(), bloom: false };
        o.size = function () {
            DPR = Math.min(window.devicePixelRatio || 1, 1.5);
            W = window.innerWidth; H = window.innerHeight;
            canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
            canvas.style.width = W + "px"; canvas.style.height = H + "px";
            c2.setTransform(DPR, 0, 0, DPR, 0, 0);
            sparks.length = 0;
            var n = S.w > 0 ? Math.round(S.w * .5) : 0;
            for (var i = 0; i < n; i++) sparks.push({ a: Math.random() * TAU, r: 30 + Math.random() * 300, s: .3 + Math.random() * 1.2, v: .2 + Math.random() * .8 });
        };
        o.render = function (now) {
            var P = pal(), cx = W * center.x, cy = H * center.y;
            var base = Math.min(W, H) * .05, len = Math.min(W, H) * (.42 + S.l * .34);
            c2.setTransform(DPR, 0, 0, DPR, 0, 0);
            c2.fillStyle = "#000"; c2.fillRect(0, 0, W, H);
            c2.globalCompositeOperation = "lighter";
            var tilt = -.42, mag = S.a * D2R;
            for (var k = 0; k < 2; k++) {
                var sgn = k ? -1 : 1;
                var ang = tilt + sgn * (Math.PI / 2) + Math.sin(phase) * mag * sgn;
                var facing = Math.max(0, Math.cos(phase + (k ? Math.PI : 0)) * Math.sin(mag));
                var boost = .35 + facing * 1.5 + flash * .8;
                c2.save(); c2.translate(cx, cy); c2.rotate(ang);
                var half = Math.tan(S.b * D2R) * len;
                var g = c2.createLinearGradient(0, 0, len, 0);
                g.addColorStop(0, rgba(P.core, .55 * boost)); g.addColorStop(.25, rgba(P.beam, .3 * boost));
                g.addColorStop(.7, rgba(P.mag, .12 * boost)); g.addColorStop(1, rgba(P.mag, 0));
                c2.fillStyle = g; c2.beginPath(); c2.moveTo(0, 0);
                c2.lineTo(len, -half); c2.lineTo(len, half); c2.closePath(); c2.fill();
                c2.restore();
            }
            for (var i = 0; i < sparks.length; i++) {
                var s = sparks[i]; s.a += s.v * .004;
                var x = cx + Math.cos(s.a) * s.r, y = cy + Math.sin(s.a) * s.r * .45;
                c2.fillStyle = rgba(P.mag, .18); c2.beginPath(); c2.arc(x, y, s.s, 0, TAU); c2.fill();
            }
            var cg = c2.createRadialGradient(cx, cy, 0, cx, cy, base * (5 + flash * 3));
            cg.addColorStop(0, rgba(P.core, .95)); cg.addColorStop(.12, rgba(P.beam, .5));
            cg.addColorStop(.4, rgba(P.mag, .16)); cg.addColorStop(1, rgba(P.mag, 0));
            c2.fillStyle = cg; c2.beginPath(); c2.arc(cx, cy, base * (5 + flash * 3), 0, TAU); c2.fill();
            c2.fillStyle = "#fff"; c2.beginPath(); c2.arc(cx, cy, base * .5, 0, TAU); c2.fill();
            if (S.guides) {
                c2.strokeStyle = rgba("#8CFF3D", .35); c2.lineWidth = 1;
                c2.beginPath(); c2.moveTo(cx, cy - len * .5); c2.lineTo(cx, cy + len * .5); c2.stroke();
                c2.strokeStyle = rgba("#4DA3FF", .3);
                c2.beginPath(); c2.ellipse(cx, cy, base * 4, base * 1.6, 0, 0, TAU); c2.stroke();
            }
            c2.globalCompositeOperation = "source-over";
        };
        o.size();
        return o;
    }
    function toFallback() {
        stop();
        R = make2D(); mode = R ? "2d" : "static";
        if (!R) { canvas.style.display = "none"; }
        paintMode(); if (R) { R.size(); kick(); }
    }

    /* ---------- звук ---------- */
    function ensureAudio() {
        if (audio || !S.sound) return;
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        try { audio = new AC(); } catch (e) { audio = null; }
    }
    function pulseSound(power) {
        if (!S.sound || reduced) return;
        ensureAudio();
        if (!audio) return;
        if (audio.state === "suspended") { try { audio.resume().catch(function () { }); } catch (e) { } }
        var t = audio.currentTime, rate = 1 / Math.max(.05, S.p);
        var g = audio.createGain(), vol = clamp(.05 * power / Math.max(1, rate * .35), .006, .05);
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + .012);
        g.gain.exponentialRampToValueAtTime(.0001, t + .34);
        var o1 = audio.createOscillator(); o1.type = "sine"; o1.frequency.setValueAtTime(150, t);
        o1.frequency.exponentialRampToValueAtTime(58, t + .3);
        var bp = audio.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 1.4;
        var nb = audio.createBufferSource(), len = Math.floor(audio.sampleRate * .18);
        var buf = audio.createBuffer(1, len, audio.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        nb.buffer = buf;
        o1.connect(g); nb.connect(bp); bp.connect(g); g.connect(audio.destination);
        o1.start(t); o1.stop(t + .36); nb.start(t); nb.stop(t + .2);
    }

    /* ---------- цикл ---------- */
    function magVec() { var a = S.a * D2R; return [Math.sin(a) * Math.cos(phase), Math.cos(a), Math.sin(a) * Math.sin(phase)]; }
    function camVec() {
        var y = cam.yaw + S.y * D2R, p = cam.pitch;
        return [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
    }
    function alignment() {
        var m = magVec(), c = camVec();
        var d = m[0] * c[0] + m[1] * c[1] + m[2] * c[2];
        return Math.abs(d);
    }
    function frame(now) {
        if (!running) { raf = null; return; }
        raf = requestAnimationFrame(frame);
        var dt = last ? Math.min(64, now - last) : 16; last = now;
        cam.yaw += (cam.tyaw - cam.yaw) * .12;
        cam.pitch += (cam.tpitch - cam.pitch) * .12;
        cam.dist += (cam.tdist - cam.dist) * .12;
        center.x += (center.tx - center.x) * .08; center.y += (center.ty - center.y) * .08;
        if (!paused()) phase = (phase + (dt / 1000) * TAU / Math.max(.05, S.p)) % TAU;
        align = alignment();
        var thr = Math.cos(S.b * D2R * .85);
        var env = clamp((align - thr) / Math.max(.001, 1 - thr), 0, 1);
        flash += (env * env - flash) * .25;
        if (align > thr && lastAlign <= thr && now - lastPulse > 90) {
            lastPulse = now; pulses++;
            var el = $("psrCount"); if (el) el.textContent = String(pulses);
            pulseSound(env);
        }
        lastAlign = align;
        if (R) R.render(now);
        paintAlign(env);
        if (shotWant) { shotWant = false; shoot(); }
        monitor(dt);
    }
    function paused() { return body.getAttribute("data-paused") === "1"; }
    function paintAlign(env) {
        var bar = $("psrAlignBar"), txt = $("psrAlignTxt");
        var v = Math.round(clamp(env, 0, 1) * 100);
        if (bar) bar.style.width = v + "%";
        if (txt) txt.textContent = v + "%";
    }
    function monitor(dt) {
        if (S.q !== "auto" || !R || mode !== "webgl" || reduced) return;
        fps.n++; fps.sum += dt; if (fps.cool > 0) fps.cool -= dt;
        if (fps.n < 45) return;
        var avg = fps.sum / fps.n; fps.n = 0; fps.sum = 0;
        if (fps.cool > 0) return;
        if (avg > 27) {
            if (quality.scale > .42 || quality.steps > 34) {
                quality.scale = Math.max(.4, quality.scale * .8);
                quality.steps = Math.max(30, Math.round(quality.steps * .78));
                if (quality.scale <= .42) quality.bloom = false;
                if (R.size) R.size(); paintMode();
            } else toFallback();
            fps.cool = 1800;
        } else if (avg < 13 && quality.scale < .8) {
            quality.scale = Math.min(.8, quality.scale * 1.12);
            quality.steps = Math.min(68, Math.round(quality.steps * 1.1));
            quality.bloom = true;
            if (R.size) R.size(); paintMode(); fps.cool = 2600;
        }
    }
    function kick() {
        if (running || reduced) { if (reduced && R) { R.render(performance.now()); paintAlign(0); } return; }
        if (document.hidden || !inView) return;
        running = true; last = 0; raf = requestAnimationFrame(frame);
    }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = null; last = 0; }
    function paintMode() {
        var el = $("psrMode"); if (!el) return;
        el.textContent = mode === "webgl" ? "webgl · " + quality.scale.toFixed(2) + "×" + (quality.bloom && R && R.bloom ? " · bloom" : "") : (mode === "2d" ? "2d · упрощено" : "статично");
    }
    function shoot() {
        try {
            var url = canvas.toDataURL("image/png");
            var a = document.createElement("a");
            a.href = url; a.download = "pulsar-404.png";
            document.body.appendChild(a); a.click(); a.remove();
            if (MK && MK.toast) MK.toast("Снимок сохранён", "spirit");
        } catch (e) { if (MK && MK.toast) MK.toast("Снимок недоступен", "danger"); }
    }

    /* ---------- интерфейс ---------- */
    function syncRange(el) {
        var mn = +el.min, mx = +el.max;
        el.style.setProperty("--p", (((+el.value - mn) / (mx - mn)) * 100).toFixed(1) + "%");
    }
    function paintValues() {
        $("psrPv").textContent = S.p.toFixed(2) + " с";
        $("psrAv").textContent = S.a + "°";
        $("psrBv").textContent = S.b + "°";
        $("psrLv").textContent = S.l.toFixed(2) + "×";
        $("psrGv").textContent = S.g + "%";
        $("psrEv").textContent = S.e.toFixed(2);
        $("psrWv").textContent = S.w + "%";
        $("psrYv").textContent = S.y + "°";
        $("psrChipP").textContent = S.p.toFixed(2) + " с";
        $("psrChipA").textContent = S.a + "°";
    }
    function applyAll() {
        $("psrP").value = S.p; $("psrA").value = S.a; $("psrB").value = S.b; $("psrL").value = S.l;
        $("psrG").value = S.g; $("psrE").value = S.e; $("psrW").value = S.w; $("psrY").value = S.y;
        $("psrQ").value = S.q; $("psrH").value = S.h; $("psrGuides").checked = S.guides;
        each(document.querySelectorAll(".psr-range"), syncRange);
        var sb = $("psrSound");
        sb.setAttribute("aria-pressed", String(S.sound));
        $("psrSoundLabel").textContent = S.sound ? "звук вкл" : "звук выкл";
        paintValues(); paintMode(); save();
    }
    function bindRange(id, key, fmt) {
        var el = $(id);
        el.addEventListener("input", function () {
            S[key] = +this.value; syncRange(this); paintValues(); save();
            if (reduced && R) R.render(performance.now());
        });
    }
    function buildNav() {
        var host = $("psrNav"); if (!host) return;
        var cfg = window.NB || window.MIMIK || {};
        var items = [], seen = {};
        function add(label, href, note, color) {
            if (!href || /^https?:/i.test(href)) return;
            var key = String(href).toLowerCase();
            if (seen[key] || key === "index.html" || key === "/index.html") return;
            seen[key] = 1; items.push({ label: label, href: href, note: note || "", color: color });
        }
        var hn = (cfg.header && cfg.header.nav) || [];
        hn.forEach(function (l) { add(l.label, l.href, l.note, "var(--beam)"); });
        (cfg.categories || []).forEach(function (c) {
            add(c.label, c.href, (c.items && c.items.length ? c.items.length + " подразд." : "категория"), "var(--mag)");
            (c.items || []).slice(0, 2).forEach(function (i) { add(i.label, i.href, i.note, "var(--acid)"); });
        });
        if (!items.length) items.push({ label: "Главная", href: "index.html", note: "начало сайта", color: "var(--beam)" });
        host.innerHTML = items.slice(0, 6).map(function (l, i) {
            return '<a class="psr-tile reveal" href="' + BASE + String(l.href).replace(/^\/+/, "") + '" style="--tc:' + l.color + ';--d:' + (i * 60) + 'ms">' +
                '<b><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' + l.label + "</b>" +
                "<span>" + (l.note || "страница сайта") + "</span></a>";
        }).join("");
    }
    function setupPath() {
        var raw = (location.pathname || "/") + (location.search || "") + (location.hash || "");
        raw = raw.replace(/[<>&"'\u0000-\u001F]/g, "");
        if (raw.length > 56) raw = raw.slice(0, 53) + "…";
        var el = $("psrPath"); el.textContent = raw || "/"; el.title = raw;
        var cfg = window.NB || window.MIMIK || {};
        var srv = (cfg.footer && cfg.footer.servers) || [];
        for (var i = 0; i < srv.length; i++) if (/подвал/i.test(srv[i].label || "")) { $("psrReport").href = srv[i].href; break; }
        $("psrHome").href = BASE + "index.html";
    }
    function setCenter() {
        if (!stage) return;
        var r = stage.getBoundingClientRect();
        if (body.getAttribute("data-cinema") === "1") { center.tx = .5; center.ty = .5; return; }
        center.tx = clamp((r.left + r.width / 2) / Math.max(1, window.innerWidth), .3, .74);
        center.ty = clamp((r.top + r.height / 2) / Math.max(1, window.innerHeight), .3, .6);
    }
    function hueShift() {
        var secs = document.querySelectorAll("[data-hue]");
        if (!secs.length || !("IntersectionObserver" in window)) return;
        var io = new IntersectionObserver(function (es) {
            es.forEach(function (e) { if (e.isIntersecting) root.style.setProperty("--hue", e.target.getAttribute("data-hue")); });
        }, { rootMargin: "-45% 0px -45% 0px" });
        each(secs, function (s) { io.observe(s); });
    }
    function revealAll() { each(document.querySelectorAll(".reveal"), function (n) { n.classList.add("is-in"); }); }

    /* ---------- старт ---------- */
    function init() {
        S = load(); applyQuality(); setupPath(); buildNav();
        if (MK && MK.reveal) MK.reveal(document); else revealAll();
        hueShift();
        R = makeGL();
        if (R) { mode = "webgl"; } else { R = make2D(); mode = R ? "2d" : "static"; if (!R) canvas.style.display = "none"; }
        applyAll(); setCenter(); center.x = center.tx; center.y = center.ty;
        /* пульт */
        bindRange("psrP", "p"); bindRange("psrA", "a"); bindRange("psrB", "b"); bindRange("psrL", "l");
        bindRange("psrG", "g"); bindRange("psrE", "e"); bindRange("psrW", "w"); bindRange("psrY", "y");
        $("psrQ").addEventListener("change", function () { S.q = this.value; applyQuality(); if (R && R.size) R.size(); paintMode(); save(); if (reduced && R) R.render(performance.now()); });
        $("psrH").addEventListener("change", function () { S.h = this.value; save(); if (reduced && R) R.render(performance.now()); });
        $("psrGuides").addEventListener("change", function () { S.guides = this.checked; save(); if (reduced && R) R.render(performance.now()); });
        $("psrSound").addEventListener("click", function () {
            S.sound = !S.sound; save();
            this.setAttribute("aria-pressed", String(S.sound));
            $("psrSoundLabel").textContent = S.sound ? "звук вкл" : "звук выкл";
            if (S.sound) { ensureAudio(); pulseSound(.6); }
            else if (audio) { try { audio.suspend(); } catch (e) { } }
        });
        $("psrPause").addEventListener("click", function () {
            var p = !paused();
            body.setAttribute("data-paused", p ? "1" : "0");
            this.setAttribute("aria-pressed", String(p));
            this.textContent = p ? "Продолжить" : "Пауза";
        });
        $("psrReset").addEventListener("click", function () {
            Object.keys(DEF).forEach(function (k) { S[k] = DEF[k]; });
            phase = 0; pulses = 0; $("psrCount").textContent = "0";
            cam.tyaw = 0; cam.tpitch = .2; cam.tdist = 13;
            applyQuality(); applyAll(); if (R && R.size) R.size();
            if (MK && MK.toast) MK.toast("Наблюдение сброшено", "spirit");
            if (reduced && R) R.render(performance.now());
        });
        $("psrRandom").addEventListener("click", function () {
            S.p = +(0.08 + Math.random() * 2.4).toFixed(2);
            S.a = Math.round(8 + Math.random() * 74);
            S.b = Math.round(4 + Math.random() * 20);
            S.l = +(0.8 + Math.random() * 1.5).toFixed(2);
            S.w = Math.round(Math.random() * 100);
            S.h = ["ice", "cyan", "violet", "ember"][(Math.random() * 4) | 0];
            applyAll(); if (reduced && R) R.render(performance.now());
            if (MK && MK.toast) MK.toast("Другой пульсар", "spirit");
        });
        $("psrShot").addEventListener("click", function () { if (reduced && R) { R.render(performance.now()); shoot(); } else shotWant = true; });
        /* режим наблюдения */
        function cinema(on) {
            body.setAttribute("data-cinema", on ? "1" : "0");
            $("psrCinema").setAttribute("aria-pressed", String(on));
            $("psrCinema").textContent = on ? "Вернуть текст" : "Смотреть на пульсар";
            setCenter(); kick();
        }
        $("psrCinema").addEventListener("click", function () { cinema(body.getAttribute("data-cinema") !== "1"); });
        $("psrExit").addEventListener("click", function () { cinema(false); });
        /* обзор */
        if (stage) {
            var px = 0, py = 0, id = null;
            stage.addEventListener("pointerdown", function (e) {
                if (e.pointerType === "touch") return;
                id = e.pointerId; px = e.clientX; py = e.clientY; dragging = true;
                try { stage.setPointerCapture(id); } catch (err) { }
            });
            stage.addEventListener("pointermove", function (e) {
                if (!dragging || e.pointerId !== id) return;
                cam.tyaw += (e.clientX - px) * .006;
                cam.tpitch = clamp(cam.tpitch - (e.clientY - py) * .005, -.9, .9);
                px = e.clientX; py = e.clientY;
                if (reduced && R) { cam.yaw = cam.tyaw; cam.pitch = cam.tpitch; R.render(performance.now()); }
            });
            function end(e) { if (e.pointerId !== id) return; dragging = false; id = null; }
            stage.addEventListener("pointerup", end); stage.addEventListener("pointercancel", end);
            stage.addEventListener("wheel", function (e) {
                e.preventDefault();
                cam.tdist = clamp(cam.tdist + (e.deltaY > 0 ? 1.1 : -1.1), 6, 34);
                if (reduced && R) { cam.dist = cam.tdist; R.render(performance.now()); }
            }, { passive: false });
        }
        document.addEventListener("keydown", function (e) {
            var t = (e.target.tagName || "").toLowerCase();
            if (t === "input" || t === "select" || t === "textarea" || e.target.isContentEditable) return;
            if (e.key === "Escape" && body.getAttribute("data-cinema") === "1") cinema(false);
            if (e.key === "m" || e.key === "M" || e.key === "ь") $("psrSound").click();
            if (e.key === " ") { e.preventDefault(); $("psrPause").click(); }
        });
        /* жизненный цикл */
        var rt = null;
        window.addEventListener("resize", function () {
            clearTimeout(rt);
            rt = setTimeout(function () { setCenter(); if (R && R.size) R.size(); if (reduced && R) R.render(performance.now()); else kick(); }, 150);
        });
        document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else kick(); });
        window.addEventListener("pagehide", function () { stop(); if (audio) { try { audio.close(); } catch (e) { } } });
        if ("IntersectionObserver" in window && stage) {
            new IntersectionObserver(function (es) { inView = es[0].isIntersecting; if (inView) kick(); else if (!document.hidden) { /* фон остаётся видимым */ } }, { threshold: 0 }).observe(stage);
        }
        window.addEventListener("scroll", function () { if (!running) kick(); }, { passive: true });
        ["pointerdown", "keydown"].forEach(function (ev) {
            window.addEventListener(ev, function once() { audioReady = true; if (S.sound) ensureAudio(); window.removeEventListener(ev, once); }, { once: true });
        });
        body.setAttribute("data-paused", "0");
        kick();
        if (reduced && R) R.render(performance.now());
    }
    var ready = MK && MK.ready ? MK.ready : Promise.resolve();
    ready.then(function () { try { init(); } catch (e) { revealAll(); if (canvas) canvas.style.display = "none"; } });
})();