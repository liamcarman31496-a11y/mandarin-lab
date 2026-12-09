export const FINALS_DATA_VERSION = 1;


export const FINAL_FAMILIES = [
    {
        id: "open",
        hanzi: "开口呼",
        title: "Open-mouth finals",
        symbol: "∅",
        description:
            "Finals without an initial i, u or ü component."
    },
    {
        id: "i-series",
        hanzi: "齐齿呼",
        title: "i-series",
        symbol: "i",
        description:
            "Finals beginning with a high front unrounded vowel or glide."
    },
    {
        id: "u-series",
        hanzi: "合口呼",
        title: "u-series",
        symbol: "u",
        description:
            "Finals beginning with a high back rounded vowel or glide."
    },
    {
        id: "ü-series",
        hanzi: "撮口呼",
        title: "ü-series",
        symbol: "ü",
        description:
            "Finals beginning with a high front rounded vowel or glide."
    }
];


export const FINAL_TYPES = [
    {
        id: "simple",
        title: "Simple vowel"
    },
    {
        id: "compound",
        title: "Compound final"
    },
    {
        id: "nasal-n",
        title: "Front nasal ending"
    },
    {
        id: "nasal-ng",
        title: "Back nasal ending"
    },
    {
        id: "rhotic",
        title: "Rhotic vowel"
    }
];


const FINAL_INVENTORY = [
    // Open-mouth finals

    ["a",    "open", "simple"],
    ["o",    "open", "simple"],
    ["e",    "open", "simple"],
    ["ai",   "open", "compound"],
    ["ei",   "open", "compound"],
    ["ao",   "open", "compound"],
    ["ou",   "open", "compound"],
    ["an",   "open", "nasal-n"],
    ["en",   "open", "nasal-n"],
    ["ang",  "open", "nasal-ng"],
    ["eng",  "open", "nasal-ng"],
    ["er",   "open", "rhotic"],
    ["ê",    "open", "simple"],

    // i-series

    ["i",    "i-series", "simple"],
    ["ia",   "i-series", "compound"],
    ["ie",   "i-series", "compound"],
    ["iao",  "i-series", "compound"],
    ["iou",  "i-series", "compound"],
    ["ian",  "i-series", "nasal-n"],
    ["in",   "i-series", "nasal-n"],
    ["iang", "i-series", "nasal-ng"],
    ["ing",  "i-series", "nasal-ng"],
    ["iong", "i-series", "nasal-ng"],

    // u-series

    ["u",    "u-series", "simple"],
    ["ua",   "u-series", "compound"],
    ["uo",   "u-series", "compound"],
    ["uai",  "u-series", "compound"],
    ["uei",  "u-series", "compound"],
    ["uan",  "u-series", "nasal-n"],
    ["uen",  "u-series", "nasal-n"],
    ["uang", "u-series", "nasal-ng"],
    ["ueng", "u-series", "nasal-ng"],
    ["ong",  "u-series", "nasal-ng"],

    // ü-series

    ["ü",    "ü-series", "simple"],
    ["üe",   "ü-series", "compound"],
    ["üan",  "ü-series", "nasal-n"],
    ["ün",   "ü-series", "nasal-n"]
];


export const FINALS = FINAL_INVENTORY.map(
    ([pinyin, family, type]) => ({
        id: `final-${pinyin}`,
        pinyin,
        family,
        type,
        uncommon: pinyin === "ê"
    })
);


export function getFinal(pinyin) {
    return FINALS.find(
        final => final.pinyin === pinyin
    ) ?? null;
}


export function getFinalsByFamily(familyId) {
    return FINALS.filter(
        final => final.family === familyId
    );
}


export function getFinalsByType(typeId) {
    return FINALS.filter(
        final => final.type === typeId
    );
}
