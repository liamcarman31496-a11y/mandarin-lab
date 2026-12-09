import {
    getSyllable
} from "./syllables.js";

import {
    markTone,
    numberTone
} from "./pinyinTones.js";


export const PINYIN_NORMALIZATION_VERSION = 1;


const TONE_MARKS = Object.freeze({
    "\u0304": 1,
    "\u0301": 2,
    "\u030C": 3,
    "\u0300": 4
});


export function parsePinyin(input) {
    if (typeof input !== "string") {
        return null;
    }

    let normalized = input
        .trim()
        .toLowerCase()
        .replace(/u:/g, "ü")
        .replace(/v/g, "ü")
        .normalize("NFC");

    if (!normalized) {
        return null;
    }

    let numericTone = null;
    let markedTone = null;

    const numericMatch = normalized.match(
        /([1-5])$/
    );

    if (numericMatch) {
        numericTone = Number(numericMatch[1]);

        normalized = normalized.slice(0, -1);
    }

    let base = "";
    let markCount = 0;

    for (const character of
        normalized.normalize("NFD")) {

        if (Object.hasOwn(TONE_MARKS, character)) {
            markCount++;
            markedTone = TONE_MARKS[character];
        } else {
            base += character;
        }
    }

    if (markCount > 1) {
        return null;
    }

    if (
        numericTone !== null &&
        markedTone !== null &&
        numericTone !== markedTone
    ) {
        return null;
    }

    base = base.normalize("NFC");

    const syllable = getSyllable(base);

    if (!syllable) {
        return null;
    }

    const tone = numericTone ?? markedTone;

    const marked = tone === null
        ? syllable.pinyin
        : markTone(syllable.pinyin, tone);

    const numbered = tone === null
        ? syllable.pinyin
        : numberTone(syllable.pinyin, tone);

    const canonicalMarkPlacement =
        markedTone === null ||
        normalized.normalize("NFC") === marked;

    let notation = "unmarked";

    if (
        numericTone !== null &&
        markedTone !== null
    ) {
        notation = "mixed";
    } else if (numericTone !== null) {
        notation = "numbered";
    } else if (markedTone !== null) {
        notation = "marked";
    }

    return {
        input,

        syllableId: syllable.id,

        base: syllable.pinyin,
        initial: syllable.initial,
        final: syllable.final,

        tone,
        toneSpecified: tone !== null,

        marked,
        numbered,
        notation,

        canonicalMarkPlacement,

        extended: syllable.extended
    };
}


export function normalizePinyin(
    input,
    { format = "marked" } = {}
) {
    const parsed = parsePinyin(input);

    if (!parsed) {
        return null;
    }

    switch (format) {
        case "base":
            return parsed.base;

        case "marked":
            return parsed.marked;

        case "numbered":
            return parsed.numbered;

        default:
            return null;
    }
}
