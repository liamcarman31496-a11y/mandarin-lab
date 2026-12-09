export const CONTRAST_DATA_VERSION = 1;


export const ASPIRATION_CONTRASTS = [
    {
        id: "aspiration-b-p",
        initials: ["b", "p"],
        group: "bilabial",
        examples: [
            [
                { hanzi: "八", pinyin: "bā", meaning: "eight" },
                { hanzi: "趴", pinyin: "pā", meaning: "lie prone" }
            ],
            [
                { hanzi: "包", pinyin: "bāo", meaning: "bag" },
                { hanzi: "抛", pinyin: "pāo", meaning: "throw" }
            ]
        ]
    },
    {
        id: "aspiration-d-t",
        initials: ["d", "t"],
        group: "alveolar",
        examples: [
            [
                { hanzi: "搭", pinyin: "dā", meaning: "put up" },
                { hanzi: "他", pinyin: "tā", meaning: "he" }
            ],
            [
                { hanzi: "刀", pinyin: "dāo", meaning: "knife" },
                { hanzi: "涛", pinyin: "tāo", meaning: "large wave" }
            ]
        ]
    },
    {
        id: "aspiration-g-k",
        initials: ["g", "k"],
        group: "velar",
        examples: [
            [
                { hanzi: "哥", pinyin: "gē", meaning: "older brother" },
                { hanzi: "科", pinyin: "kē", meaning: "branch of study" }
            ],
            [
                { hanzi: "姑", pinyin: "gū", meaning: "aunt" },
                { hanzi: "哭", pinyin: "kū", meaning: "cry" }
            ]
        ]
    },
    {
        id: "aspiration-j-q",
        initials: ["j", "q"],
        group: "alveolopalatal",
        examples: [
            [
                { hanzi: "鸡", pinyin: "jī", meaning: "chicken" },
                { hanzi: "七", pinyin: "qī", meaning: "seven" }
            ],
            [
                { hanzi: "家", pinyin: "jiā", meaning: "home" },
                { hanzi: "掐", pinyin: "qiā", meaning: "pinch" }
            ]
        ]
    },
    {
        id: "aspiration-zh-ch",
        initials: ["zh", "ch"],
        group: "retroflex",
        examples: [
            [
                { hanzi: "知", pinyin: "zhī", meaning: "know" },
                { hanzi: "吃", pinyin: "chī", meaning: "eat" }
            ],
            [
                { hanzi: "猪", pinyin: "zhū", meaning: "pig" },
                { hanzi: "出", pinyin: "chū", meaning: "go out" }
            ]
        ]
    },
    {
        id: "aspiration-z-c",
        initials: ["z", "c"],
        group: "dental-alveolar",
        examples: [
            [
                { hanzi: "资", pinyin: "zī", meaning: "resources" },
                { hanzi: "疵", pinyin: "cī", meaning: "flaw" }
            ],
            [
                { hanzi: "租", pinyin: "zū", meaning: "rent" },
                { hanzi: "粗", pinyin: "cū", meaning: "coarse" }
            ]
        ]
    }
];


export function getAspirationContrast(initial) {
    return ASPIRATION_CONTRASTS.find(
        contrast => contrast.initials.includes(initial)
    ) ?? null;
}


export function getAspirationContrastById(id) {
    return ASPIRATION_CONTRASTS.find(
        contrast => contrast.id === id
    ) ?? null;
}


export const ARTICULATION_CONTRASTS = [
    {
        id: "place-unaspirated-affricates",
        title: "Unaspirated affricates",
        initials: ["z", "zh", "j"],
        examples: [
            [
                { hanzi: "租", pinyin: "zū", meaning: "rent" },
                { hanzi: "猪", pinyin: "zhū", meaning: "pig" },
                { hanzi: "居", pinyin: "jū", meaning: "reside" }
            ],
            [
                { hanzi: "资", pinyin: "zī", meaning: "resources" },
                { hanzi: "知", pinyin: "zhī", meaning: "know" },
                { hanzi: "鸡", pinyin: "jī", meaning: "chicken" }
            ]
        ]
    },
    {
        id: "place-aspirated-affricates",
        title: "Aspirated affricates",
        initials: ["c", "ch", "q"],
        examples: [
            [
                { hanzi: "粗", pinyin: "cū", meaning: "coarse" },
                { hanzi: "出", pinyin: "chū", meaning: "go out" },
                { hanzi: "区", pinyin: "qū", meaning: "district" }
            ],
            [
                { hanzi: "疵", pinyin: "cī", meaning: "flaw" },
                { hanzi: "吃", pinyin: "chī", meaning: "eat" },
                { hanzi: "七", pinyin: "qī", meaning: "seven" }
            ]
        ]
    },
    {
        id: "place-fricatives",
        title: "Fricatives",
        initials: ["s", "sh", "x"],
        examples: [
            [
                { hanzi: "苏", pinyin: "sū", meaning: "revive" },
                { hanzi: "书", pinyin: "shū", meaning: "book" },
                { hanzi: "需", pinyin: "xū", meaning: "need" }
            ],
            [
                { hanzi: "丝", pinyin: "sī", meaning: "silk" },
                { hanzi: "诗", pinyin: "shī", meaning: "poem" },
                { hanzi: "西", pinyin: "xī", meaning: "west" }
            ]
        ]
    }
];


export function getArticulationContrast(initial) {
    return ARTICULATION_CONTRASTS.find(
        contrast => contrast.initials.includes(initial)
    ) ?? null;
}


export function getArticulationContrastById(id) {
    return ARTICULATION_CONTRASTS.find(
        contrast => contrast.id === id
    ) ?? null;
}
