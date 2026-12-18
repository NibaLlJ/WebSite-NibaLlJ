/* cfg.js — единственный источник данных. Синхронно в <head> до boot.js.
Подкатегории добавляются ОДНОЙ строкой в categories[].items — их видят и шапка, и футер. */
window.NB = {
    brand: "NibaLlJ",
    brandSub: "Основатель Проекта",
    date: "17.12.2026",
    developer: {
        name: "NibaLlJ", role: "Основатель Проекта", title: "Разработчик",
        id: "788708217579372604", avatar: "image/developer", letter: "N",
        a1: "#34D399", a2: "var(--violet,#8B5CF6)", accent: "var(--em,#34D399)"
    },
    emoji: {
        home: "1564620069646901248", about: "1473972370241880084",
        projects: "1473972363673731214", worlds: "1473972365355520144",
        vr: "1473968396050890891", cosmos: "1408809480594129108",
        link: "1473972351648399401", code: "1473968388203085935",
        lock: "1473972384154386514", dev: "1473971294583128137.webp",
        book: "1564620353664450640", spark: "1473972812241965137.gif",
        years: "1473972807430836275.gif"
    },
    icons: {
        "nav.home": "1564620069646901248.png", "nav.about": "1473972370241880084.png",
        "nav.projects": "1473972363673731214.png", "nav.worlds": "1473972365355520144.png",
        "site.code": "1473968388203085935.png", "site.lock": "1473972384154386514.png",
        "foot.nav": "1564620353664450640.png", "foot.mimik": "1473972351648399401.png",
        "foot.srv": "1564623921574060072.png", "foot.dev": "1473971294583128137.webp"
    },
    /* КАТЕГОРИИ: href — страница категории, items — выпадающий список. +1 строка = +1 подкатегория. */
    categories: [
        {
            id: "projects", label: "Личные Проекты", short: "Проекты", href: "projects/projects.html", icon: "1564623923444711534.png",
            items: [
                { label: "Бот Мимик", href: "projects/mimik.html", note: "Приватный Discord-бот с потерянным будущим", icon: "1564623921574060072.png" },
                { label: "Сайты и Партнёры", href: "projects/sites.html", note: "Сайты разработчика и партнёры бота", icon: "1473968388203085935.png" },
                { label: "Разработка модов", href: "projects/mods.html", note: "Моды для My Winter Car как исток моддинга", icon: "1466417278529568901.png" },
                { label: "Гейм-Дев", href: "projects/gamedev.html", note: "Безуспешные попытки построить свою игру прошлого", icon: "1466025749226983434.png" }
            ]
        },
        {
            id: "worlds", label: "Ролевые Проекты", short: "Ролевые", href: "worlds/worlds.html", icon: "1564615142539268216.png",
            items: [
                { label: "VIRTUAL REALITY", href: "worlds/virtual-reality.html", note: "Самый масштабный РП мир в истории BeamNG, брошенный на пол пути", icon: "1473968396050890891.png" },
            ]
        },
        {
            id: "dreams", label: "Несбывшиеся Мечты", short: "Мечты", href: "dreams/dreams.html", icon: "1506868141219647528.png",
            items: [
                { label: "Блогерство", href: "dreams/youtube.html", note: "Попытка быть великим, не имея никакого таланта в монтаже", icon: "1506690947738763294.png" },
            ]
        }
    ],
    templates: {},
    header: {
        nav: [
            { label: "Главная", href: "index.html", icon: "1564620069646901248.png" },
            { label: "Об NibaLlJ", href: "about.html", icon: "1564623919967772703.png" },
        ]
    },
    footer: {
        about: "Прошлое с будущим, собранное в одном месте. Только здесь можно узнать о потерянном будущем, найденном прошлом и грустной жизни.",
        tags: ["Основатель Мимик", "Амбассадор Одиночества"],
        navGroups: [
            { id: "site", title: "Навигация", emoji: "1564620353664450640" },
            { id: "mimik", title: "Проект Мимик", emoji: "1564623921574060072" }
        ],
        nav: [
            { label: "Сайт бота Мимик", href: "https://mimics.pages.dev", group: "mimik", icon: "1540937685550768158.gif" },
        ],
        servers: [
            { label: "Мимик — In Development", href: "https://discord.gg/uA9b2V9NCt", note: "Сервер поддержки бота", icon: "image/devser" },
            { label: "Подвалыши Мимика", href: "https://discord.gg/BM7mShK5Cp", note: "Сервер разработчика", icon: "image/ofser" }
        ],
        plaqueTitle: "Однажды каждый попадает куда хочет",
        plaqueText: "Главное надеяться, верить и хотеть. А самое.. Не унывать.",
        years: "2023 — 2027 · От надежды до веры в лучшее",
        creditLeft: "Создано при поддержке",
        creditRight: "Разработано с",
        creditTail: "для пользователей by",
        author: "NibaLlJ"
    }
};