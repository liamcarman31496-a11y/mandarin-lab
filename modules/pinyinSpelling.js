export const PINYIN_SPELLING_VERSION = 1;


const ZERO_INITIAL_SPELLINGS = {
    i: "yi",
    ia: "ya",
    ie: "ye",
    iao: "yao",
    iou: "you",
    ian: "yan",
    in: "yin",
    iang: "yang",
    ing: "ying",
    iong: "yong",

    u: "wu",
    ua: "wa",
    uo: "wo",
    uai: "wai",
    uei: "wei",
    uan: "wan",
    uen: "wen",
    uang: "wang",
    ueng: "weng",

    "ü": "yu",
    "üe": "yue",
    "üan": "yuan",
    "ün": "yun"
};


const ABBREVIATED_FINALS = {
    iou: "iu",
    uei: "ui",
    uen: "un"
};


const UMLAUT_OMISSION_INITIALS = new Set([
    "j",
    "q",
    "x"
]);


export function spellSyllable(initial, final) {
    if (!initial) {
        return ZERO_INITIAL_SPELLINGS[final] ?? final;
    }

    let writtenFinal =
        ABBREVIATED_FINALS[final] ?? final;

    if (
        UMLAUT_OMISSION_INITIALS.has(initial) &&
        writtenFinal.startsWith("ü")
    ) {
        writtenFinal =
            "u" + writtenFinal.slice(1);
    }

    return initial + writtenFinal;
}


export function getFinalSpellingRules(final) {
    const rules = [];

    const standalone =
        ZERO_INITIAL_SPELLINGS[final];

    const abbreviated =
        ABBREVIATED_FINALS[final];

    if (standalone) {
        rules.push({
            type: "zero-initial",
            title: "Without an initial",
            from: final,
            to: standalone,
            explanation:
                "Use the conventional y or w spelling " +
                "when this final begins a syllable."
        });
    }

    if (abbreviated) {
        rules.push({
            type: "abbreviation",
            title: "Abbreviated spelling",
            from: final,
            to: abbreviated,
            explanation:
                "This final is shortened in written " +
                "Pinyin when preceded by an initial."
        });
    }

    if (final.startsWith("ü")) {
        rules.push({
            type: "umlaut-omission",
            title: "After j, q and x",
            from: final,
            to: "u" + final.slice(1),
            explanation:
                "The umlaut is omitted after j, q and x, " +
                "but the vowel remains ü rather than u."
        });
    }

    if (final === "ü" || final === "üe") {
        rules.push({
            type: "umlaut-retention",
            title: "After n and l",
            from: final,
            to: final,
            explanation:
                "Retain the umlaut after n and l " +
                "to distinguish ü from u."
        });
    }

    return rules;
}
