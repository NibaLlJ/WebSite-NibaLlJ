/* tool/footer.js — футер сайта NibaLlJ. <script src="tool/footer.js" defer></script> + <div id="nb-footer"></div>.
Запуск надёжный: рендер на DOMContentLoaded напрямую из window.NB, без зависимости от промисов boot/ui.
Если cfg пришёл позже — перерисовка по событию MK "cfg" (один раз, по ссылке). Сам cfg не грузит.
Категории и подкатегории — из NB.categories (общий источник с шапкой). Слева в бренде — аватар разработчика. */
(function () {
    "use strict";
    if (window.NB_FOOTER) return;
    window.NB_FOOTER = true;
    var BASE = window.NB_BASE || document.baseURI;
    if (BASE.charAt(BASE.length - 1) !== "/") BASE += "/";
    var MK = window.MK;
    function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function emojiSrc(id) { var s = String(id == null ? "" : id).trim(); if (!s) return ""; if (/\.(png|gif|webp)$/i.test(s)) return "https://cdn.discordapp.com/emojis/" + s; return "https://cdn.discordapp.com/emojis/" + s + ".png?size=32"; }
    function emojiImg(id, s) { var u = emojiSrc(id); return u ? '<img src="' + esc(u) + '" alt="" width="' + s + '" height="' + s + '" decoding="async" style="--es:' + s + 'px">' : ""; }
    var DISCORD_PATH = "M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.058a.082.082 0 0 0 .031.056 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .078-.011c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .079.01c.12.099.246.198.373.292a.077.077 0 0 1-.006.128 12.3 12.3 0 0 1-1.873.891.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.029 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.055c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.029ZM8.02 15.331c-1.183 0-2.157-1.086-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.211 0 2.176 1.095 2.157 2.42 0 1.332-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.086-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.211 0 2.176 1.095 2.157 2.42 0 1.332-.946 2.418-2.157 2.418Z";
    var EXT = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';
    var DEFAULTS = {
        brand: "NibaLlJ", brandSub: "Основатель Проекта",
        about: "Личный сайт-визитка разработчика: проекты, миры и всё, чем живёт NibaLlJ.",
        tags: ["Код открыт", "Данные защищены"],
        developerTitle: "Разработчик",
        developer: { name: "NibaLlJ", role: "Основатель Проекта", id: "788708217579372604", avatar: "image/developer", letter: "N", a1: "#34D399", a2: "var(--violet,#8B5CF6)", accent: "var(--em,#34D399)" },
        navGroups: [
            { id: "site", title: "Навигация", emoji: "1564620353664450640" },
            { id: "mimik", title: "Проект Мимик", emoji: "1473972351648399401" }
        ],
        nav: [],
        servers: [
            { label: "Мимик — In Development", href: "https://discord.gg/uA9b2V9NCt", note: "Сервер поддержки бота", icon: "image/devser" },
            { label: "Подвалыши Мимика", href: "https://discord.gg/BM7mShK5Cp", note: "Сервер разработчика", icon: "image/ofser" }
        ],
        plaqueTitle: "О сайте",
        plaqueText: "Код сайта открыт для изучения и адаптации. Материалы и данные разработчика защищены © и доступны только для просмотра.",
        years: "2023 — 2027 · от идеи до масштабного проекта без будущего",
        creditLeft: "Создано при поддержке", creditRight: "Разработано с", creditTail: "для пользователей by", author: "NibaLlJ"
    };
    var DATA = {}, CATS = [], FLAT = [];
    function readData() {
        var m = window.NB || {}, over = m.footer || {};
        DATA = {}; Object.keys(DEFAULTS).forEach(function (k) { DATA[k] = DEFAULTS[k]; });
        if (m.brand) DATA.brand = m.brand;
        if (m.brandSub) DATA.brandSub = m.brandSub;
        Object.keys(over).forEach(function (k) { if (over[k] != null) DATA[k] = over[k]; });
        var dev = {}; Object.keys(DEFAULTS.developer).forEach(function (k) { dev[k] = DEFAULTS.developer[k]; });
        var md = m.developer || {}, od = over.developer || {};
        Object.keys(md).forEach(function (k) { if (md[k] != null) dev[k] = md[k]; });
        Object.keys(od).forEach(function (k) { if (od[k] != null) dev[k] = od[k]; });
        DATA.developer = dev;
        if (!Array.isArray(DATA.navGroups) || !DATA.navGroups.length) DATA.navGroups = DEFAULTS.navGroups;
        CATS = Array.isArray(m.categories) ? m.categories : [];
        FLAT = (m.header && Array.isArray(m.header.nav) ? m.header.nav : []).concat(CATS.map(function (c) { return { label: c.label, href: c.href, icon: c.icon, group: "site" }; }));
        if (!Array.isArray(DATA.nav)) DATA.nav = [];
    }
    var CSS = [
        '#nb-footer{flex:none;margin-top:auto;display:block}',
        '.mkf{position:relative;overflow:hidden;border-top:1px solid var(--line,rgba(120,220,170,.14));background:color-mix(in srgb,var(--bg2,#08150E) 84%,transparent);font-family:var(--body,"Manrope",system-ui,sans-serif);color:var(--text,#E4F5EA)}',
        '.mkf *,.mkf *::before,.mkf *::after{box-sizing:border-box}',
        '.mkf a{text-decoration:none;color:inherit}',
        '.mkf ul{margin:0;padding:0;list-style:none}',
        '.mkf h3,.mkf h4,.mkf p{margin:0}',
        '.mkf::before{content:"";position:absolute;inset:0 0 auto 0;height:2px;background:linear-gradient(90deg,transparent,var(--em,#34D399),var(--acid,#A3E635),var(--violet,#8B5CF6),var(--lav,#A78BFA),transparent);background-size:220% 100%;animation:mkf-slide 9s linear infinite;opacity:.9}',
        '@keyframes mkf-slide{to{background-position:220% 0}}',
        '.mkf-glow{position:absolute;pointer-events:none;left:50%;top:-160px;width:620px;height:320px;transform:translateX(-50%);border-radius:50%;filter:blur(90px);opacity:.3;background:radial-gradient(circle,hsl(var(--hue,150) 80% 50%),transparent 70%)}',
        '.mkf-mark{position:absolute;right:-16px;bottom:-30px;font-family:var(--mono,"JetBrains Mono",monospace);font-size:190px;font-weight:800;line-height:1;opacity:.05;pointer-events:none;color:var(--em,#34D399);animation:mkf-float 11s ease-in-out infinite;user-select:none}',
        '@keyframes mkf-float{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-14px) rotate(2deg)}}',
        '.mkf-wrap{position:relative;z-index:1;width:100%;max-width:var(--maxw,1160px);margin:0 auto;padding:0 24px}',
        '.mkf-grid{display:grid;grid-template-columns:1.3fr 1fr 1.25fr;gap:36px;padding:52px 0 34px}',
        '.mkf.mkf-anim .mkf-col{opacity:0;transform:translateY(20px);transition:opacity .7s var(--ease,ease),transform .7s var(--ease,ease)}',
        '.mkf.mkf-anim .mkf-col.mkf-in{opacity:1;transform:none}',
        '.mkf h3{font-family:var(--mono,"JetBrains Mono",monospace);font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted,#6F8F7E);margin-bottom:15px;font-weight:700}',
        '.mkf h3::before{content:"// ";color:var(--em,#34D399)}',
        '.mkf-brand{display:flex;align-items:center;gap:12px}',
        '.mkf-logo{position:relative;overflow:hidden;width:44px;height:44px;border-radius:12px;flex:none;display:grid;place-items:center;background:linear-gradient(140deg,var(--em,#34D399),var(--violet,#8B5CF6));border:1px solid color-mix(in srgb,var(--em,#34D399) 55%,transparent);box-shadow:0 0 0 3px color-mix(in srgb,var(--em,#34D399) 12%,transparent),0 10px 26px color-mix(in srgb,var(--em,#34D399) 30%,transparent);transition:transform .45s var(--ease,ease)}',
        '.mkf-brand:hover .mkf-logo{transform:rotate(-6deg) scale(1.07)}',
        '.mkf-logo b{font-family:var(--mono,"JetBrains Mono",monospace);font-size:18px;font-weight:800;color:#04150C;transition:opacity .35s ease}',
        '.mkf-logo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .4s ease}',
        '.mkf-logo.mkf-has-img img{opacity:1}',
        '.mkf-logo.mkf-has-img b{opacity:0}',
        '.mkf-brand b{font-family:var(--mono,"JetBrains Mono",monospace);font-size:16px;font-weight:800;display:block;line-height:1.15;letter-spacing:-.02em}',
        '.mkf-brand i{font-style:normal;font-family:var(--mono,"JetBrains Mono",monospace);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted,#6F8F7E)}',
        '.mkf-brand i::before{content:"// ";color:var(--em,#34D399)}',
        '.mkf-about p{color:var(--soft,#A8C7B4);font-size:14px;max-width:330px;margin-top:14px;line-height:1.65}',
        '.mkf-tags{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}',
        '.mkf-tag{display:inline-flex;align-items:center;gap:8px;padding:5px 11px;border-radius:7px;font-family:var(--mono,"JetBrains Mono",monospace);font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--soft,#A8C7B4);border:1px solid var(--line,rgba(120,220,170,.14));background:var(--glass,rgba(140,255,190,.045))}',
        '.mkf-tag img{width:14px;height:14px;object-fit:contain}',
        '.mkf-dev{margin-top:22px;padding-top:18px;border-top:1px dashed var(--line,rgba(120,220,170,.14));max-width:400px}',
        '.mkf-dev h3{display:flex;align-items:center;gap:8px;margin-bottom:12px}',
        '.mkf-h-ico{display:inline-flex;flex:none;color:var(--dca,var(--em,#34D399))}',
        '.mkf-h-ico img{width:15px;height:15px;object-fit:contain;display:block}',
        '.mkf-pcard{position:relative;overflow:hidden;display:flex;align-items:center;gap:13px;padding:16px 17px;border-radius:14px;border:1px solid color-mix(in srgb,var(--dca,#34D399) 56%,transparent);background:radial-gradient(130% 170% at 100% 0%,color-mix(in srgb,var(--dc2,#8B5CF6) 26%,transparent),transparent 62%),linear-gradient(120deg,color-mix(in srgb,var(--dc1,#34D399) 20%,transparent),color-mix(in srgb,var(--dc2,#8B5CF6) 14%,transparent));box-shadow:inset 3px 0 0 var(--dca,#34D399),0 0 0 1px color-mix(in srgb,var(--dca,#34D399) 22%,transparent),0 16px 38px color-mix(in srgb,var(--dc1,#34D399) 18%,transparent);transition:transform .3s var(--ease,ease),box-shadow .3s ease}',
        '.mkf-pcard::before{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 32%,rgba(255,255,255,.14) 47%,transparent 63%);background-size:260% 100%;animation:mkf-sheen 5.5s linear infinite}',
        '@keyframes mkf-sheen{0%{background-position:190% 0}100%{background-position:-90% 0}}',
        '.mkf-pcard:hover{transform:translateY(-3px);box-shadow:inset 3px 0 0 var(--dca,#34D399),0 0 0 1px color-mix(in srgb,var(--dca,#34D399) 38%,transparent),0 22px 48px color-mix(in srgb,var(--dc1,#34D399) 28%,transparent)}',
        '.mkf-ava{position:relative;overflow:hidden;width:54px;height:54px;border-radius:14px;flex:none;display:grid;place-items:center;background:linear-gradient(135deg,var(--a1,#34D399),var(--a2,#8B5CF6));box-shadow:0 8px 24px color-mix(in srgb,var(--a1,#34D399) 36%,transparent);z-index:1}',
        '.mkf-ava b{font-family:var(--mono,"JetBrains Mono",monospace);font-weight:800;font-size:21px;color:#04150C;transition:opacity .35s ease}',
        '.mkf-ava img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .45s ease}',
        '.mkf-ava.mkf-has-img img{opacity:1}',
        '.mkf-ava.mkf-has-img b{opacity:0}',
        '.mkf-pbody{min-width:0;position:relative;z-index:1}',
        '.mkf-name{font-family:var(--mono,"JetBrains Mono",monospace);font-size:16px;font-weight:800;letter-spacing:-.02em;display:block;line-height:1.3}',
        '.mkf-role{display:flex;align-items:center;gap:6px;font-family:var(--mono,"JetBrains Mono",monospace);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--dca,#34D399);margin-top:4px;line-height:1.45}',
        '.mkf-role::before{content:">";font-weight:800}',
        '.mkf-id{font-family:var(--mono,"JetBrains Mono",monospace);font-size:11px;color:var(--muted,#6F8F7E);word-break:break-all;display:block;margin-top:3px}',
        '.mkf-links{display:flex;flex-direction:column;gap:9px}',
        '.mkf-links a{position:relative;display:inline-flex;align-items:center;gap:9px;font-size:13.5px;font-family:var(--mono,"JetBrains Mono",monospace);color:var(--soft,#A8C7B4);transition:color .25s ease,transform .25s ease;width:fit-content}',
        '.mkf-links a img{width:16px;height:16px;object-fit:contain;flex:none}',
        '.mkf-links a::after{content:"";width:0;height:1px;background:currentColor;transition:width .28s var(--ease,ease)}',
        '.mkf-links a:hover{color:var(--em,#34D399);transform:translateX(4px)}',
        '.mkf-links a:hover::after{width:16px}',
        '.mkf-links a:focus-visible{outline:2px solid var(--em,#34D399);outline-offset:4px;border-radius:6px}',
        '.mkf-navgroup{margin-bottom:20px}',
        '.mkf-navgroup:last-child{margin-bottom:0}',
        '.mkf-navgroup h4{display:flex;align-items:center;gap:8px;margin:0 0 11px;font-family:var(--mono,"JetBrains Mono",monospace);font-size:10px;letter-spacing:.16em;text-transform:uppercase;font-weight:700;color:var(--muted,#6F8F7E)}',
        '.mkf-g-ico{display:inline-flex;flex:none}',
        '.mkf-g-ico img{width:14px;height:14px;object-fit:contain;display:block}',
        '.mkf-navcat{padding-top:16px;border-top:1px dashed var(--line,rgba(120,220,170,.14))}',
        '.mkf-catlink{display:inline-flex;align-items:center;gap:8px;color:var(--soft,#A8C7B4);transition:color .25s ease}',
        '.mkf-catlink:hover{color:var(--em,#34D399)}',
        '.mkf-catlink:focus-visible{outline:2px solid var(--em,#34D399);outline-offset:4px;border-radius:6px}',
        '.mkf-catlink svg{opacity:.55;transition:transform .25s var(--ease,ease),opacity .25s ease}',
        '.mkf-catlink:hover svg{opacity:1;transform:translate(2px,-2px)}',
        '.mkf-sublinks{position:relative;padding-left:10px}',
        '.mkf-sublinks::before{content:"";position:absolute;left:2px;top:5px;bottom:5px;width:1px;background:linear-gradient(180deg,color-mix(in srgb,var(--em,#34D399) 55%,transparent),transparent)}',
        '.mkf-sublinks a{font-size:12.5px;color:var(--muted,#6F8F7E);padding-left:15px}',
        '.mkf-sublinks a:hover{color:var(--em,#34D399)}',
        '.mkf nav.mkf-col>h3{padding-bottom:14px;margin-bottom:18px;border-bottom:1px dashed var(--line,rgba(120,220,170,.14))}',
        '.mkf-srv{display:flex;flex-direction:column;gap:9px;margin-bottom:24px}',
        '.mkf-srv a{display:flex;align-items:center;gap:11px;padding:10px 12px;border-radius:10px;border:1px solid var(--line,rgba(120,220,170,.14));background:var(--glass,rgba(140,255,190,.045));transition:transform .3s var(--ease,ease),border-color .3s ease,background-color .3s ease}',
        '.mkf-srv a:hover{transform:translateY(-3px);border-color:color-mix(in srgb,var(--violet,#8B5CF6) 55%,transparent);background:var(--glass2,rgba(140,255,190,.09))}',
        '.mkf-srv a:focus-visible{outline:2px solid var(--violet,#8B5CF6);outline-offset:3px}',
        '.mkf-srv .mkf-ico{position:relative;overflow:hidden;width:34px;height:34px;border-radius:9px;flex:none;display:grid;place-items:center;color:#fff;background:linear-gradient(140deg,var(--em,#34D399),var(--violet,#8B5CF6));box-shadow:0 6px 16px color-mix(in srgb,var(--violet,#8B5CF6) 30%,transparent)}',
        '.mkf-srv .mkf-ico img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .45s ease}',
        '.mkf-srv .mkf-ico.mkf-has img{opacity:1}',
        '.mkf-srv .mkf-ico.mkf-has .mkf-dc{opacity:0}',
        '.mkf-srv b{display:block;font-size:13px;font-weight:700;line-height:1.3}',
        '.mkf-srv span.mkf-note{display:block;font-size:10.5px;color:var(--muted,#6F8F7E);font-family:var(--mono,"JetBrains Mono",monospace)}',
        '.mkf-srv .mkf-ext{margin-left:auto;color:var(--muted,#6F8F7E);flex:none;transition:transform .3s ease,color .3s ease}',
        '.mkf-srv a:hover .mkf-ext{color:var(--em,#34D399);transform:translate(3px,-3px)}',
        '.mkf-dc{position:relative;display:inline-grid;place-items:center;flex:none;line-height:0;width:19px;height:19px}',
        '.mkf-dc svg{width:100%;height:100%;display:block;transition:opacity .3s ease}',
        '.mkf-dc img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .35s ease}',
        '.mkf-dc.mkf-png img{opacity:1}',
        '.mkf-dc.mkf-png svg{opacity:0}',
        '.mkf-join{position:relative;overflow:hidden;margin-top:14px;padding:15px 16px 14px;border-radius:12px;border:1px solid color-mix(in srgb,var(--violet,#8B5CF6) 45%,transparent);background:radial-gradient(130% 160% at 100% 0%,color-mix(in srgb,var(--em,#34D399) 12%,transparent),transparent 60%),linear-gradient(120deg,color-mix(in srgb,var(--violet,#8B5CF6) 16%,transparent),color-mix(in srgb,var(--violet,#8B5CF6) 6%,transparent));box-shadow:inset 3px 0 0 var(--violet,#8B5CF6),0 10px 28px color-mix(in srgb,var(--violet,#8B5CF6) 15%,transparent)}',
        '.mkf-join::before{content:"";position:absolute;left:0;top:0;width:100%;height:2px;background:linear-gradient(90deg,var(--violet,#8B5CF6),color-mix(in srgb,var(--em,#34D399) 70%,transparent),transparent)}',
        '.mkf-join p{font-size:13px;line-height:1.66;color:var(--soft,#A8C7B4)}',
        '.mkf-join p b{color:var(--text,#E4F5EA);font-weight:800}',
        '.mkf-join img{width:18px;height:18px;object-fit:contain;vertical-align:-4px;margin-right:6px}',
        '.mkf-bottom{border-top:1px solid var(--line,rgba(120,220,170,.14));padding:22px 0 30px;display:flex;flex-direction:column;align-items:center;gap:9px;text-align:center}',
        '.mkf-prompt{font-family:var(--mono,"JetBrains Mono",monospace);font-size:12px;color:var(--muted,#6F8F7E);display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-items:center}',
        '.mkf-ps1{color:var(--em,#34D399);font-weight:700}',
        '.mkf-ps2{color:var(--lav,#A78BFA)}',
        '.mkf-caret{display:inline-block;width:7px;height:13px;background:var(--em,#34D399);animation:mkf-blink 1.1s steps(2) infinite}',
        '@keyframes mkf-blink{50%{opacity:0}}',
        '.mkf-years{font-family:var(--mono,"JetBrains Mono",monospace);font-size:12px;color:var(--soft,#A8C7B4);letter-spacing:.03em}',
        '.mkf-years img{width:18px;height:18px;vertical-align:-3px}',
        '.mkf-credit{font-size:13px;color:var(--muted,#6F8F7E);display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;line-height:1.6}',
        '.mkf-credit b{color:var(--text,#E4F5EA);font-weight:800}',
        '.mkf-credit .mkf-sep{color:var(--em,#34D399)}',
        '.mkf-devava{position:relative;overflow:hidden;display:inline-grid;place-items:center;width:16px;height:16px;border-radius:5px;vertical-align:3px;margin-right:5px;background:linear-gradient(135deg,var(--em,#34D399),var(--violet,#8B5CF6))}',
        '.mkf-devava b{font-size:9px;font-weight:800;color:#04150C;font-family:var(--mono,"JetBrains Mono",monospace)}',
        '.mkf-devava img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .4s ease}',
        '.mkf-devava.mkf-has-img img{opacity:1}',
        '.mkf-devava.mkf-has-img b{opacity:0}',
        '.mkf-heart{color:var(--danger,#FF4D5E);display:inline-block;animation:mkf-beat 1.7s ease-in-out infinite}',
        '@keyframes mkf-beat{0%,100%{transform:scale(1)}25%{transform:scale(1.25)}45%{transform:scale(1)}}',
        '.mkf-top{display:inline-flex;align-items:center;gap:7px;margin-top:4px;font-family:var(--mono,"JetBrains Mono",monospace);font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted,#6F8F7E);padding:7px 14px;border-radius:7px;border:1px solid var(--line,rgba(120,220,170,.14));transition:color .3s ease,border-color .3s ease,transform .3s var(--ease,ease)}',
        '.mkf-top:hover{color:var(--em,#34D399);border-color:var(--em,#34D399);transform:translateY(-3px)}',
        '.mkf-top:focus-visible{outline:2px solid var(--em,#34D399);outline-offset:3px}',
        '@media (max-width:1020px){.mkf-grid{grid-template-columns:1fr 1fr}.mkf-about{grid-column:1/-1}}',
        '@media (max-width:760px){.mkf-grid{grid-template-columns:1fr;gap:30px;padding:40px 0 26px}.mkf-mark{font-size:130px;right:-20px}.mkf-dev{max-width:none}}',
        '@media (prefers-reduced-motion:reduce){.mkf *,.mkf *::before,.mkf *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}.mkf.mkf-anim .mkf-col{opacity:1;transform:none}}'
    ].join("\n");
    function probe(path, exts) {
        if (MK && MK.probe) return MK.probe(path, exts);
        return new Promise(function (res) {
            var list = exts || [".png", ".webp", ".jpg", ".jpeg"], i = 0;
            (function next() {
                if (i >= list.length) { res(null); return; }
                var p = new Image();
                p.onload = function () { res(p.src); };
                p.onerror = function () { i++; next(); };
                p.src = BASE + String(path).replace(/\.(png|webp|jpe?g|gif)$/i, "") + list[i];
            })();
        });
    }
    function devAva() { return '<span class="mkf-devava" data-devava="1"><b>' + esc(DATA.developer.letter || "N") + '</b><img alt="" decoding="async"></span>'; }
    function linkLi(l) {
        var ext = /^https?:/i.test(l.href);
        return '<li><a href="' + esc(ext ? l.href : BASE + l.href) + '"' + (ext ? ' target="_blank" rel="noopener noreferrer"' : "") + ">" +
            (l.icon ? '<img src="' + esc(emojiSrc(l.icon)) + '" alt="" decoding="async">' : "") + esc(l.label) + "</a></li>";
    }
    function navBlocks() {
        var buckets = {};
        FLAT.concat(DATA.nav).forEach(function (l) {
            var g = String(l.group || "site");
            (buckets[g] || (buckets[g] = [])).push(l);
        });
        var out = "", known = {};
        DATA.navGroups.forEach(function (g) {
            known[g.id] = 1;
            var items = buckets[g.id] || [];
            if (!items.length) return;
            out += '<div class="mkf-navgroup"><h4><span class="mkf-g-ico">' + emojiImg(g.emoji, 14) + "</span>" + esc(g.title || "") + "</h4>" +
                '<ul class="mkf-links">' + items.map(linkLi).join("") + "</ul></div>";
            /* подкатегории группы site — общим источником с шапкой */
            if (g.id === "site") {
                CATS.forEach(function (c) {
                    var items2 = Array.isArray(c.items) ? c.items : [];
                    if (!items2.length) return;
                    out += '<div class="mkf-navgroup mkf-navcat"><h4><a class="mkf-catlink" href="' + esc(BASE + c.href) + '">' +
                        '<span class="mkf-g-ico">' + emojiImg(c.icon, 14) + "</span>" + esc(c.label) + EXT + "</a></h4>" +
                        '<ul class="mkf-links mkf-sublinks">' + items2.map(linkLi).join("") + "</ul></div>";
                });
            }
        });
        var orphan = [];
        Object.keys(buckets).forEach(function (k) { if (!known[k]) orphan = orphan.concat(buckets[k]); });
        if (orphan.length) out += '<div class="mkf-navgroup"><ul class="mkf-links">' + orphan.map(linkLi).join("") + "</ul></div>";
        return out;
    }
    function build() {
        var d = DATA.developer;
        var srv = (DATA.servers || []).map(function (s) {
            return '<a href="' + esc(s.href) + '" target="_blank" rel="noopener noreferrer">' +
                '<span class="mkf-ico" data-srv="' + esc(s.icon || "") + '"><span class="mkf-dc"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + DISCORD_PATH + '"/></svg></span><img alt="" decoding="async"></span>' +
                "<span><b>" + esc(s.label) + '</b><span class="mkf-note">' + esc(s.note || "") + "</span></span>" +
                '<span class="mkf-ext"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg></span></a>';
        }).join("");
        var tags = (DATA.tags || []).map(function (t, i) {
            return '<span class="mkf-tag">' + emojiImg(i ? "1408809480594129108" : "1473968388203085935", 14) + esc(t) + "</span>";
        }).join("");
        return '<footer class="mkf" role="contentinfo">' +
            '<span class="mkf-glow" aria-hidden="true"></span>' +
            '<span class="mkf-mark" aria-hidden="true">&lt;/&gt;</span>' +
            '<div class="mkf-wrap"><div class="mkf-grid">' +
            '<div class="mkf-col mkf-about">' +
            '<a class="mkf-brand" href="' + esc(BASE + "index.html") + '"><span class="mkf-logo" data-logo="1"><b>' + esc(d.letter || "N") + '</b><img alt="Аватар ' + esc(d.name) + '" decoding="async"></span>' +
            "<span><b>" + esc(DATA.brand) + "</b><i>" + esc(DATA.brandSub) + "</i></span></a>" +
            "<p>" + emojiImg("1540937685550768158.gif", 18) + " " + esc(DATA.about) + '</p><div class="mkf-tags">' + tags + "</div>" +
            '<div class="mkf-dev"><h3><span class="mkf-h-ico" style="--dca:' + esc(d.accent) + '">' + emojiImg("1473971294583128137.webp", 15) + "</span>" + esc(DATA.developerTitle) + "</h3>" +
            '<div class="mkf-pcard" style="--dc1:' + esc(d.a1) + ";--dc2:" + esc(d.a2) + ";--dca:" + esc(d.accent) + '">' +
            '<span class="mkf-ava" data-avatar="' + esc(d.avatar) + '" style="--a1:' + esc(d.a1) + ";--a2:" + esc(d.a2) + '"><b>' + esc(d.letter) + '</b><img alt="Аватар ' + esc(d.name) + '" decoding="async"></span>' +
            '<span class="mkf-pbody"><b class="mkf-name">' + esc(d.name) + '</b><span class="mkf-role">' + esc(d.role) + '</span><span class="mkf-id">Discord ID: ' + esc(d.id) + "</span></span></div></div>" +
            "</div>" +
            '<nav class="mkf-col" aria-label="Навигация в подвале"><h3>Навигация</h3>' + navBlocks() + "</nav>" +
            '<div class="mkf-col"><h3>Сервера</h3><div class="mkf-srv">' + srv + "</div>" +
            '<div class="mkf-join"><p>' + emojiImg("1474357879367794931", 18) + "<b>" + esc(DATA.plaqueTitle) + ".</b> " + esc(DATA.plaqueText) + "</p></div>" +
            "</div></div>" +
            '<div class="mkf-bottom">' +
            '<div class="mkf-prompt"><span class="mkf-ps1">niballj@site</span>:<span class="mkf-ps2">~</span>$ <span>echo "Млечное Прошлое • Потерянное Будущее"</span><i class="mkf-caret"></i></div>' +
            '<div class="mkf-years">' + emojiImg("1473972807430836275.gif", 18) + " " + esc(DATA.years) + " " + emojiImg("1473972807430836275.gif", 18) + "</div>" +
            '<div class="mkf-credit"><span>' + emojiImg("1473972812241965137.gif", 18) + " " + esc(DATA.creditLeft) + " " + devAva() + "<b>" + esc(DATA.author) + "</b></span>" +
            '<span class="mkf-sep">•</span><span>' + emojiImg("1473968388203085935", 18) + " " + esc(DATA.creditRight) + ' <span class="mkf-heart">❤️</span> ' + esc(DATA.creditTail) + " " + devAva() + "<b>" + esc(DATA.author) + "</b></span></div>" +
            '<a class="mkf-top" href="#top">Наверх<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></a>' +
            "</div></div></footer>";
    }
    var observer = null, renderedRef = null, started = false;
    function render() {
        readData();
        renderedRef = window.NB || null;
        var host = document.getElementById("nb-footer");
        if (!host) { host = document.createElement("div"); host.id = "nb-footer"; document.body.appendChild(host); }
        host.innerHTML = build();
        var footer = host.querySelector(".mkf");
        probe(DATA.developer.avatar).then(function (u) {
            Array.prototype.forEach.call(host.querySelectorAll(".mkf-ava[data-avatar],.mkf-logo[data-logo],[data-devava]"), function (box) {
                var img = box.querySelector("img");
                if (u && img) { img.src = u; box.classList.add(box.hasAttribute("data-devava") || box.classList.contains("mkf-ava") || box.classList.contains("mkf-logo") ? "mkf-has-img" : "mkf-has-img"); }
                else if (img) img.remove();
            });
        });
        Array.prototype.forEach.call(host.querySelectorAll(".mkf-ico[data-srv]"), function (box) {
            var src = box.getAttribute("data-srv"); if (!src) return;
            probe(src, [".png", ".webp", ".jpg", ".jpeg"]).then(function (u) {
                var img = box.querySelector("img");
                if (u && img) { img.src = u; box.classList.add("mkf-has"); } else if (img) img.remove();
            });
        });
        probe("image/discord", [".png", ".webp"]).then(function (u) {
            if (!u) return;
            Array.prototype.forEach.call(host.querySelectorAll(".mkf-dc"), function (box) {
                if (box.classList.contains("mkf-png")) return;
                var img = document.createElement("img"); img.alt = ""; img.decoding = "async"; img.src = u;
                box.appendChild(img); box.classList.add("mkf-png");
            });
        });
        var cols = host.querySelectorAll(".mkf-col");
        if (observer) { observer.disconnect(); observer = null; }
        var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if ("IntersectionObserver" in window && !reduce) {
            footer.classList.add("mkf-anim");
            observer = new IntersectionObserver(function (es) {
                es.forEach(function (en) { if (!en.isIntersecting) return; en.target.classList.add("mkf-in"); observer.unobserve(en.target); });
            }, { threshold: 0.05, rootMargin: "0px 0px -20px 0px" });
            Array.prototype.forEach.call(cols, function (c, i) { c.style.transitionDelay = (i * 90) + "ms"; observer.observe(c); });
            setTimeout(function () { Array.prototype.forEach.call(cols, function (c) { c.classList.add("mkf-in"); }); }, 2500);
        }
        if (MK && MK.hydrate) MK.hydrate(host);
    }
    function init() {
        if (started) return;
        started = true;
        if (!document.getElementById("mkf-style")) { var st = document.createElement("style"); st.id = "mkf-style"; st.textContent = CSS; document.head.appendChild(st); }
        render();
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
    else init();
    if (MK && MK.on) MK.on("cfg", function (cfg) { if (started && cfg !== renderedRef) render(); });
})();