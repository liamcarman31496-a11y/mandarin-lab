import {
    getSyllable
} from "./syllables.js";


export const PINYIN_TONES_VERSION = 1;


export const TONES = Object.freeze([
    Object.freeze({
        number: 1,
        name: "First tone",
        description: "High level",
        mark: "\u0304"
    }),
    Object.freeze({
        number: 2,
        name: "Second tone",
        description: "Rising",
        mark: "\u0301"
    }),
    Object.freeze({
        number: 3,
        name: "Third tone",
        description: "Low or dipping",
        mark: "\u030C"
    }),
    Object.freeze({
        number: 4,
        name: "Fourth tone",
        description: "Falling",
        mark: "\u0300"
    }),
    Object.freeze({
        number: 5,
        name: "Neutral tone",
        description: "Context-dependent",
        mark: ""
    })
]);


export function getTone(number) {
    return TONES.find(
        tone => tone.number === number
    ) ?? null;
}


function getTonePlacement(pinyin) {
    const letters = [...pinyin];

    for (const vowel of ["a", "e", "ê"]) {
        const index = letters.indexOf(vowel);

        if (index !== -1) {
            return index;
        }
    }

    const ouIndex = pinyin.indexOf("ou");

    if (ouIndex !== -1) {
        return ouIndex;
    }

    for (let i = letters.length - 1; i >= 0; i--) {
        if ("aeiouüê".includes(letters[i])) {
            return i;
        }
    }

    // Exceptional syllabic consonants.
    const nasalIndex = letters.indexOf("m");

    if (nasalIndex !== -1) {
        return nasalIndex;
    }

    return letters.indexOf("n");
}


export function markTone(pinyin, toneNumber) {
    const syllable = getSyllable(pinyin);
    const tone = getTone(toneNumber);

    if (!syllable || !tone) {
        return null;
    }

    const base = syllable.pinyin;

    if (toneNumber === 5) {
        return base;
    }

    const letters = [...base];
    const index = getTonePlacement(base);

    if (index === -1) {
        return null;
    }

    letters[index] += tone.mark;

    return letters.join("").normalize("NFC");
}


export function numberTone(pinyin, toneNumber) {
    const syllable = getSyllable(pinyin);
    const tone = getTone(toneNumber);

    if (!syllable || !tone) {
        return null;
    }

    return `${syllable.pinyin}${toneNumber}`;
}


export function getTonalForms(pinyin) {
    const syllable = getSyllable(pinyin);

    if (!syllable) {
        return [];
    }

    return TONES.map(tone => ({
        base: syllable.pinyin,
        tone: tone.number,
        marked: markTone(
            syllable.pinyin,
            tone.number
        ),
        numbered: numberTone(
            syllable.pinyin,
            tone.number
        )
    }));
}
