import {
    INITIALS,
    getInitial
} from "./phoneticsData.js";

import {
    getFinal
} from "./finalsData.js";

import {
    getCompatibleFinals
} from "./syllableCompatibility.js";

import {
    EXTENDED_SYLLABLES
} from "./extendedSyllables.js";

import {
    spellSyllable
} from "./pinyinSpelling.js";

import {
    getSpecialFinalRealization
} from "./finalRealizations.js";


export const SYLLABLES_VERSION = 1;


const INITIAL_STATES = [
    "",
    ...INITIALS.map(initial => initial.pinyin)
];


function createMainSyllable(initial, final) {
    const pinyin = spellSyllable(initial, final);

    return Object.freeze({
        id: `syllable-${pinyin}`,

        pinyin,
        initial,
        final,

        extended: false,

        category: "main",

        uncommon: getFinal(final).uncommon,

        realizationId:
            getSpecialFinalRealization(
                initial,
                final
            )?.id ?? null
    });
}


export const MAIN_SYLLABLES = Object.freeze(
    INITIAL_STATES.flatMap(initial =>
        getCompatibleFinals(initial).map(final =>
            createMainSyllable(initial, final)
        )
    )
);


export const SYLLABLES = Object.freeze([
    ...MAIN_SYLLABLES,
    ...EXTENDED_SYLLABLES
]);


const SYLLABLE_INDEX = new Map(
    SYLLABLES.map(syllable => [
        syllable.pinyin,
        syllable
    ])
);


const COMPONENT_INDEX = new Map(
    SYLLABLES
        .filter(syllable =>
            syllable.initial !== null &&
            syllable.final !== null
        )
        .map(syllable => [
            `${syllable.initial}:${syllable.final}`,
            syllable
        ])
);


export function getSyllable(pinyin) {
    if (typeof pinyin !== "string") {
        return null;
    }

    const normalized = pinyin
        .trim()
        .toLowerCase()
        .replace(/u:/g, "ü")
        .replace(/v/g, "ü")
        .normalize("NFC");

    return SYLLABLE_INDEX.get(normalized) ?? null;
}


export function getSyllableByComponents(
    initial,
    final
) {
    return COMPONENT_INDEX.get(
        `${initial}:${final}`
    ) ?? null;
}


export function getSyllables({
    includeExtended = false
} = {}) {
    return includeExtended
        ? SYLLABLES
        : MAIN_SYLLABLES;
}


export function getSyllablesByInitial(
    initial,
    options = {}
) {
    return getSyllables(options).filter(
        syllable => syllable.initial === initial
    );
}


export function getSyllablesByFinal(
    final,
    options = {}
) {
    return getSyllables(options).filter(
        syllable => syllable.final === final
    );
}


export function getSyllableDetails(pinyin) {
    const syllable = getSyllable(pinyin);

    if (!syllable) {
        return null;
    }

    return {
        ...syllable,

        initialData:
            syllable.initial
                ? getInitial(syllable.initial)
                : null,

        finalData:
            syllable.final
                ? getFinal(syllable.final)
                : null,

        realization:
            getSpecialFinalRealization(
                syllable.initial,
                syllable.final
            )
    };
}
