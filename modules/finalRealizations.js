export const FINAL_REALIZATIONS_VERSION = 1;


export const SPECIAL_I_REALIZATIONS = [
    {
        id: "i-dental-alveolar",

        final: "i",

        initials: ["z", "c", "s"],

        syllables: ["zi", "ci", "si"],

        ipa: "ɹ̩",

        title: "Dental-alveolar apical vowel",

        instruction:
            "Maintain a tongue configuration close to " +
            "that of the preceding consonant while " +
            "continuing voicing. Do not move the tongue " +
            "into the ordinary i vowel position.",

        examples: [
            {
                hanzi: "资",
                pinyin: "zī",
                meaning: "Resources"
            },
            {
                hanzi: "疵",
                pinyin: "cī",
                meaning: "Flaw"
            },
            {
                hanzi: "丝",
                pinyin: "sī",
                meaning: "Silk"
            }
        ]
    },

    {
        id: "i-retroflex",

        final: "i",

        initials: ["zh", "ch", "sh", "r"],

        syllables: ["zhi", "chi", "shi", "ri"],

        ipa: "ɻ̩",

        title: "Retroflex apical vowel",

        instruction:
            "Maintain the retracted tongue configuration " +
            "associated with the preceding consonant " +
            "while continuing voicing. Avoid shifting " +
            "into the ordinary i vowel position.",

        examples: [
            {
                hanzi: "知",
                pinyin: "zhī",
                meaning: "Know"
            },
            {
                hanzi: "吃",
                pinyin: "chī",
                meaning: "Eat"
            },
            {
                hanzi: "诗",
                pinyin: "shī",
                meaning: "Poem"
            },
            {
                hanzi: "日",
                pinyin: "rì",
                meaning: "Day"
            }
        ]
    }
];


export function getSpecialFinalRealization(initial, final) {
    return SPECIAL_I_REALIZATIONS.find(
        realization =>
            realization.final === final &&
            realization.initials.includes(initial)
    ) ?? null;
}


export function getFinalRealizations(final) {
    return SPECIAL_I_REALIZATIONS.filter(
        realization => realization.final === final
    );
}
