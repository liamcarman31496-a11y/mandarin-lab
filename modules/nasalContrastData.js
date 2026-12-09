export const NASAL_CONTRAST_DATA_VERSION = 1;


export const NASAL_CONTRASTS = [
    {
        id: "nasal-an-ang",
        finals: ["an", "ang"],
        examples: [
            [
                {
                    hanzi: "班",
                    pinyin: "bān",
                    meaning: "Class"
                },
                {
                    hanzi: "帮",
                    pinyin: "bāng",
                    meaning: "Help"
                }
            ],
            [
                {
                    hanzi: "山",
                    pinyin: "shān",
                    meaning: "Mountain"
                },
                {
                    hanzi: "商",
                    pinyin: "shāng",
                    meaning: "Commerce"
                }
            ]
        ]
    },

    {
        id: "nasal-en-eng",
        finals: ["en", "eng"],
        examples: [
            [
                {
                    hanzi: "真",
                    pinyin: "zhēn",
                    meaning: "Real"
                },
                {
                    hanzi: "争",
                    pinyin: "zhēng",
                    meaning: "Compete"
                }
            ],
            [
                {
                    hanzi: "陈",
                    pinyin: "chén",
                    meaning: "Surname Chen"
                },
                {
                    hanzi: "成",
                    pinyin: "chéng",
                    meaning: "Succeed"
                }
            ]
        ]
    },

    {
        id: "nasal-in-ing",
        finals: ["in", "ing"],
        examples: [
            [
                {
                    hanzi: "心",
                    pinyin: "xīn",
                    meaning: "Heart"
                },
                {
                    hanzi: "星",
                    pinyin: "xīng",
                    meaning: "Star"
                }
            ],
            [
                {
                    hanzi: "林",
                    pinyin: "lín",
                    meaning: "Forest"
                },
                {
                    hanzi: "灵",
                    pinyin: "líng",
                    meaning: "Spirit"
                }
            ]
        ]
    },

    {
        id: "nasal-ian-iang",
        finals: ["ian", "iang"],
        examples: [
            [
                {
                    hanzi: "千",
                    pinyin: "qiān",
                    meaning: "Thousand"
                },
                {
                    hanzi: "枪",
                    pinyin: "qiāng",
                    meaning: "Gun"
                }
            ],
            [
                {
                    hanzi: "先",
                    pinyin: "xiān",
                    meaning: "First"
                },
                {
                    hanzi: "香",
                    pinyin: "xiāng",
                    meaning: "Fragrant"
                }
            ]
        ]
    },

    {
        id: "nasal-uan-uang",
        finals: ["uan", "uang"],
        examples: [
            [
                {
                    hanzi: "关",
                    pinyin: "guān",
                    meaning: "Close"
                },
                {
                    hanzi: "光",
                    pinyin: "guāng",
                    meaning: "Light"
                }
            ],
            [
                {
                    hanzi: "宽",
                    pinyin: "kuān",
                    meaning: "Wide"
                },
                {
                    hanzi: "筐",
                    pinyin: "kuāng",
                    meaning: "Basket"
                }
            ]
        ]
    }
];


export function getNasalContrast(final) {
    return NASAL_CONTRASTS.find(
        contrast => contrast.finals.includes(final)
    ) ?? null;
}


export function getNasalContrastById(id) {
    return NASAL_CONTRASTS.find(
        contrast => contrast.id === id
    ) ?? null;
}
