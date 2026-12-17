/* tool/ui.js — общий рантайм страниц. Грузится из boot.js.
data-cfg · эмодзи · значки · decode · reveal · copy/acc/tabs · тосты · счётчики · прогресс · наверх · внешние ссылки.
Идемпотентно. Тема живёт в boot (MK.setTheme). */
(function () {
    "use strict";
    if (window.NB_UI) return;
    window.NB_UI = true;
    var MK = window.MK;
    if (!MK) return;
    MK.ready.then(function (cfg) {
        applyCfg(cfg); hydrate(document); externalLinks(document);
        initReveal(); initDecode(); initDelegates(); initProgress(); initToTop(); initKeys(); observeDom();
        MK.emit("ui:ready", cfg);
    });
    function each(l, f) { Array.prototype.forEach.call(l || [], f); }
    MK.each = each;
    function applyCfg(cfg) {
        each(document.querySelectorAll("[data-cfg]"), function (el) {
            var path = el.getAttribute("data-cfg").split("."), v = cfg;
            for (var i = 0; i < path.length; i++) { v = v && v[path[i]]; }
            if (v == null || v === "") return;
            el.textContent = (el.getAttribute("data-prefix") || "") + v + (el.getAttribute("data-suffix") || "");
        });
    }
    MK.applyCfg = function () { applyCfg(MK.cfg()); };
    function hydrate(scope) {
        scope = scope || document;
        each(scope.querySelectorAll("[data-emoji]"), function (el) {
            if (el.dataset.emojiDone === "1") return;
            el.dataset.emojiDone = "1";
            var size = parseInt(el.getAttribute("data-size"), 10) || 18;
            var url = MK.emojiURL(el.getAttribute("data-emoji"));
            if (!url) return;
            var img = document.createElement("img");
            img.className = "mk-emoji"; img.src = url; img.width = size; img.height = size;
            img.alt = ""; img.loading = "lazy"; img.decoding = "async";
            img.style.setProperty("--es", size + "px");
            el.insertBefore(img, el.firstChild);
        });
        each(scope.querySelectorAll("[data-icon]"), function (el) {
            if (el.dataset.iconDone === "1") return;
            el.dataset.iconDone = "1";
            var size = parseInt(el.getAttribute("data-size"), 10) || 16, html = "";
            try { html = MK.icon(el.getAttribute("data-icon"), size) || ""; } catch (e) { }
            if (html) { el.outerHTML = html; return; }
            el.className = "mk-ico mk-ico-fb";
            el.style.setProperty("--is", size + "px");
            el.setAttribute("aria-hidden", "true");
            el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="7"/><path d="M12 9v6M9 12h6"/></svg>';
        });
        each(scope.querySelectorAll("[data-srv-icon]"), function (box) {
            if (box.dataset.probed === "1") return;
            box.dataset.probed = "1";
            var img = box.querySelector("img");
            MK.probe(box.getAttribute("data-srv-icon")).then(function (src) {
                if (src && img) { img.src = src; box.classList.add("has"); } else if (img) img.remove();
            });
        });
        each(scope.querySelectorAll('img[src*="cdn.discordapp.com/emojis/"]'), function (img) {
            if (img.dataset.mkFixed === "1") return;
            img.dataset.mkFixed = "1";
            img.classList.add("mk-emoji");
            if (!img.hasAttribute("alt")) img.alt = "";
            if (!img.hasAttribute("loading")) img.loading = "lazy";
            if (!img.hasAttribute("decoding")) img.decoding = "async";
            var w = parseInt(img.getAttribute("width"), 10) || 18;
            if (!img.hasAttribute("height")) img.height = w;
            img.style.setProperty("--es", w + "px");
        });
        each(scope.querySelectorAll("img"), function (img) {
            if (img.dataset.mkLazy === "1") return;
            img.dataset.mkLazy = "1";
            if (!img.hasAttribute("loading") && !img.closest(".mkh,.mkf")) img.loading = "lazy";
            if (!img.hasAttribute("decoding")) img.decoding = "async";
        });
    }
    MK.hydrate = hydrate;
    document.addEventListener("error", function (e) {
        var t = e.target;
        if (!t || t.nodeName !== "IMG" || !t.classList.contains("mk-emoji")) return;
        var fb = document.createElement("span");
        fb.className = "mk-emoji-fb";
        fb.style.setProperty("--es", (t.getAttribute("width") || 18) + "px");
        if (t.parentNode) t.parentNode.replaceChild(fb, t);
    }, true);
    /* scramble-decode для [data-decode] — терминальный вход заголовков */
    function initDecode() {
        var nodes = document.querySelectorAll("[data-decode]");
        if (!nodes.length || MK.reduced()) return;
        var CH = "01<>/{}[]#$%&*+=~";
        each(nodes, function (el) {
            if (el.dataset.decodeDone === "1") return;
            el.dataset.decodeDone = "1";
            var fin = el.textContent, len = fin.length, start = performance.now(), dur = 650 + len * 26;
            el.setAttribute("aria-label", fin);
            (function step(now) {
                var p = Math.min(1, (now - start) / dur), out = "";
                for (var i = 0; i < len; i++) {
                    var c = fin[i];
                    if (c === " " || c === "\n") { out += c; continue; }
                    out += (p * len * 1.2 - i * .4 > 1) ? c : CH[(Math.random() * CH.length) | 0];
                }
                el.textContent = out;
                if (p < 1) requestAnimationFrame(step); else el.textContent = fin;
            })(start);
        });
    }
    var io = null;
    function initReveal() {
        var nodes = document.querySelectorAll(".reveal:not(.is-in)");
        if (!nodes.length) return;
        if (!("IntersectionObserver" in window) || MK.reduced()) { each(nodes, function (n) { n.classList.add("is-in"); }); return; }
        if (!io) io = new IntersectionObserver(function (es) {
            es.forEach(function (en) { if (!en.isIntersecting) return; en.target.classList.add("is-in"); io.unobserve(en.target); });
        }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });
        each(nodes, function (n) { io.observe(n); });
    }
    MK.reveal = function (scope) {
        var nodes = (scope || document).querySelectorAll(".reveal:not(.is-in)");
        if (!io || MK.reduced()) { each(nodes, function (n) { n.classList.add("is-in"); }); return; }
        each(nodes, function (n) { io.observe(n); });
    };
    function initDelegates() {
        document.addEventListener("click", function (e) {
            var copy = e.target.closest("[data-copy],[data-copy-link]");
            if (copy) {
                e.preventDefault();
                var text = copy.getAttribute("data-copy");
                if (copy.hasAttribute("data-copy-link")) {
                    var id = copy.getAttribute("data-copy-link");
                    text = location.origin + location.pathname + (id ? "#" + id : "");
                }
                writeClipboard(text).then(function (ok) {
                    toast(ok ? "Скопировано" : "Не удалось скопировать", ok ? "em" : "danger");
                    if (ok) { copy.classList.add("is-ok"); setTimeout(function () { copy.classList.remove("is-ok"); }, 900); }
                });
                return;
            }
            var acc = e.target.closest("[data-acc-head]");
            if (acc) {
                e.preventDefault();
                var item = acc.closest("[data-acc-item]"), group = acc.closest("[data-acc]");
                var open = item.getAttribute("data-open") === "1";
                if (group && group.getAttribute("data-acc") === "single" && !open) {
                    each(group.querySelectorAll("[data-acc-item][data-open='1']"), function (o) { setAcc(o, false); });
                }
                setAcc(item, !open);
                MK.emit("acc:toggle", { item: item, open: !open });
                return;
            }
            var tab = e.target.closest("[data-tab]");
            if (tab) {
                e.preventDefault();
                var set = tab.closest("[data-tabs]"), key = tab.getAttribute("data-tab");
                each(set.querySelectorAll("[data-tab]"), function (t) { t.setAttribute("aria-selected", t === tab ? "true" : "false"); });
                each(set.querySelectorAll("[data-tab-panel]"), function (p) { p.hidden = p.getAttribute("data-tab-panel") !== key; });
                MK.emit("tab:change", key);
            }
        });
    }
    function setAcc(item, open) {
        item.setAttribute("data-open", open ? "1" : "0");
        var h = item.querySelector("[data-acc-head]"), b = item.querySelector("[data-acc-body]");
        if (h) h.setAttribute("aria-expanded", open ? "true" : "false");
        if (b) b.hidden = !open;
    }
    MK.setAcc = setAcc;
    function writeClipboard(t) {
        if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(function () { return true; }).catch(function () { return legacyCopy(t); });
        return Promise.resolve(legacyCopy(t));
    }
    function legacyCopy(t) {
        try {
            var ta = document.createElement("textarea");
            ta.value = t; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;left:-9999px;top:0";
            document.body.appendChild(ta); ta.select();
            var ok = document.execCommand("copy");
            document.body.removeChild(ta);
            return ok;
        } catch (e) { return false; }
    }
    MK.copy = function (t) { return writeClipboard(t).then(function (ok) { toast(ok ? "Скопировано" : "Не удалось скопировать", ok ? "em" : "danger"); return ok; }); };
    function toast(text, tone) {
        var host = document.getElementById("mk-toasts");
        if (!host) { host = document.createElement("div"); host.id = "mk-toasts"; host.setAttribute("role", "status"); host.setAttribute("aria-live", "polite"); document.body.appendChild(host); }
        while (host.children.length > 2) host.removeChild(host.firstChild);
        var t = document.createElement("div");
        t.className = "mk-toast";
        t.style.setProperty("--acc", "var(--" + (tone || "em") + ")");
        t.innerHTML = "<i></i><span></span>";
        t.lastChild.textContent = text;
        host.appendChild(t);
        setTimeout(function () { t.classList.add("out"); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 260); }, 2400);
    }
    MK.toast = toast;
    MK.count = function (el, to, opts) {
        opts = opts || {};
        var from = parseFloat(el.getAttribute("data-from")) || 0;
        var dur = MK.reduced() ? 0 : (opts.dur || 900), dec = opts.dec || 0, start = performance.now();
        if (el._raf) cancelAnimationFrame(el._raf);
        function step(now) {
            var p = dur ? Math.min(1, (now - start) / dur) : 1;
            var e = 1 - Math.pow(1 - p, 3);
            el.textContent = (opts.prefix || "") + fmt(from + (to - from) * e, dec) + (opts.suffix || "");
            if (p < 1) el._raf = requestAnimationFrame(step); else el._raf = null;
        }
        el._raf = requestAnimationFrame(step);
    };
    function fmt(v, dec) {
        var s = dec ? v.toFixed(dec) : String(Math.round(v)), parts = s.split(".");
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
        return parts.join(",");
    }
    MK.fmt = fmt;
    function initProgress() {
        var bar = document.querySelector("[data-mk-progress]");
        if (!bar) return;
        var fill = bar.firstElementChild || bar.appendChild(document.createElement("i")), tick = false;
        function upd() {
            tick = false;
            var h = document.documentElement.scrollHeight - window.innerHeight;
            fill.style.width = ((h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0) * 100).toFixed(2) + "%";
        }
        window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
        window.addEventListener("resize", upd);
        MK.on("doc:rendered", upd);
        upd();
    }
    function initToTop() {
        if (!document.body.hasAttribute("data-totop") || document.querySelector(".mk-totop")) return;
        var b = document.createElement("button");
        b.type = "button"; b.className = "mk-totop"; b.title = "Наверх"; b.setAttribute("aria-label", "Наверх");
        b.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
        b.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: MK.reduced() ? "auto" : "smooth" }); });
        document.body.appendChild(b);
        var tick = false;
        function upd() { tick = false; b.classList.toggle("on", window.scrollY > 600); }
        window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
        upd();
    }
    function initKeys() {
        document.addEventListener("keydown", function (e) {
            var tag = (e.target.tagName || "").toLowerCase();
            var typing = tag === "input" || tag === "textarea" || e.target.isContentEditable;
            if (e.key === "/" && !typing) { var s = document.querySelector("[data-mk-search]"); if (s) { e.preventDefault(); s.focus(); s.select(); } }
            if (e.key === "Escape" && typing && e.target.hasAttribute("data-mk-search")) {
                e.target.value = ""; e.target.dispatchEvent(new Event("input", { bubbles: true })); e.target.blur();
            }
        });
    }
    function externalLinks(scope) {
        each((scope || document).querySelectorAll('a[href^="http"]'), function (a) {
            if (a.dataset.mkExt === "1") return;
            a.dataset.mkExt = "1";
            try { if (new URL(a.href).origin !== location.origin) { a.target = "_blank"; a.rel = "noopener noreferrer"; } } catch (e) { }
        });
    }
    MK.externalLinks = externalLinks;
    function observeDom() {
        var pending = false, queue = [];
        new MutationObserver(function (muts) {
            muts.forEach(function (m) { each(m.addedNodes, function (n) { if (n.nodeType === 1) queue.push(n); }); });
            if (pending || !queue.length) return;
            pending = true;
            requestAnimationFrame(function () {
                pending = false;
                queue.splice(0).forEach(function (n) { hydrate(n); externalLinks(n); });
            });
        }).observe(document.body, { childList: true, subtree: true });
    }
})();