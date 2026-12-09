export const EXTENDED_SYLLABLES_VERSION = 1;


// Preliminary extended inventory based on
// CC-CEDICT, snapshot 2026-12-07.
//
// Classifications require further linguistic review.
// These syllables are excluded from the default chart.

const ENTRIES = [
    ["bia",   "b", "ia",   "expressive"],
    ["biang", "b", "iang", "regional"],
    ["biu",   "b", "iou",  "onomatopoeia"],
    ["fiao",  "f", "iao",  "regional"],
    ["ging",  "g", "ing",  "marginal"],
    ["hm",    null, null,  "interjection"],
    ["hng",   null, null,  "interjection"],
    ["m",     null, null,  "syllabic-nasal"],
    ["nun",   "n", "uen",  "rare-lexical"],
    ["rua",   "r", "ua",   "rare-lexical"],
    ["sei",   "s", "ei",   "variant"],
    ["tei",   "t", "ei",   "rare-lexical"],
    ["yo",    null, null,  "interjection"]
];


export const EXTENDED_SYLLABLES = Object.freeze(
    ENTRIES.map(
        ([pinyin, initial, final, category]) =>
            Object.freeze({
                id: `syllable-extended-${pinyin}`,
                pinyin,
                initial,
                final,
                category,
                extended: true,
                provisional: true,
                source: "CC-CEDICT",
                sourceDate: "2026-12-07"
            })
    )
);


export function getExtendedSyllable(pinyin) {
    return EXTENDED_SYLLABLES.find(
        syllable => syllable.pinyin === pinyin
    ) ?? null;
}
