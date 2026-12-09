export const SYLLABLE_COMPATIBILITY_VERSION = 1;


// Expanded finals, before Pinyin spelling transformations.
// Empty string represents the absence of an initial.
//
// Preliminary Standard Mandarin teaching inventory.
// Rare syllables require additional lexical validation.

const COMPATIBILITY_ROWS = {
    "": `
        a o e ai ei ao ou an en ang eng er ê
        i ia ie iao iou ian in iang ing iong
        u ua uo uai uei uan uen uang ueng
        ü üe üan ün
    `,

    b: `
        a o ai ei ao an en ang eng
        i ie iao ian in ing u
    `,

    p: `
        a o ai ei ao ou an en ang eng
        i ie iao ian in ing u
    `,

    m: `
        a o e ai ei ao ou an en ang eng
        i ie iao iou ian in ing u
    `,

    f: `
        a o ei ou an en ang eng u
    `,

    d: `
        a e ai ei ao ou an en ang eng ong
        i ia ie iao iou ian ing
        u uo uei uan uen
    `,

    t: `
        a e ai ao ou an ang eng ong
        i ie iao ian ing
        u uo uei uan uen
    `,

    n: `
        a e ai ei ao ou an en ang eng ong
        i ie iao iou ian in iang ing
        u uo uan
        ü üe
    `,

    l: `
        a o e ai ei ao ou an ang eng ong
        i ia ie iao iou ian in iang ing
        u uo uan uen
        ü üe
    `,

    g: `
        a e ai ei ao ou an en ang eng ong
        u ua uo uai uei uan uen uang
    `,

    k: `
        a e ai ei ao ou an en ang eng ong
        u ua uo uai uei uan uen uang
    `,

    h: `
        a e ai ei ao ou an en ang eng ong
        u ua uo uai uei uan uen uang
    `,

    j: `
        i ia ie iao iou ian in iang ing iong
        ü üe üan ün
    `,

    q: `
        i ia ie iao iou ian in iang ing iong
        ü üe üan ün
    `,

    x: `
        i ia ie iao iou ian in iang ing iong
        ü üe üan ün
    `,

    zh: `
        a e ai ei ao ou an en ang eng ong i
        u ua uo uai uei uan uen uang
    `,

    ch: `
        a e ai ao ou an en ang eng ong i
        u ua uo uai uei uan uen uang
    `,

    sh: `
        a e ai ei ao ou an en ang eng i
        u ua uo uai uei uan uen uang
    `,

    r: `
        e ao ou an en ang eng ong i
        u uo uei uan uen
    `,

    z: `
        a e ai ei ao ou an en ang eng ong i
        u uo uei uan uen
    `,

    c: `
        a e ai ao ou an en ang eng ong i
        u uo uei uan uen
    `,

    s: `
        a e ai ao ou an en ang eng ong i
        u uo uei uan uen
    `
};


export const SYLLABLE_COMPATIBILITY = Object.freeze(
    Object.fromEntries(
        Object.entries(COMPATIBILITY_ROWS).map(
            ([initial, finals]) => [
                initial,
                Object.freeze(
                    finals.trim().split(/\s+/u)
                )
            ]
        )
    )
);


export function getCompatibleFinals(initial) {
    return Object.hasOwn(
        SYLLABLE_COMPATIBILITY,
        initial
    )
        ? SYLLABLE_COMPATIBILITY[initial]
        : [];
}


export function isLegalSyllable(initial, final) {
    return getCompatibleFinals(initial).includes(final);
}
