export const VOWEL_DATA_VERSION = 1;


// Coordinates:
// backness: 0 = front, 1 = back
// height:   0 = close, 1 = open
//
// Coordinates are illustrative, not measured.


export const VOWEL_TARGETS = {
    i: {
        ipa: "i",
        height: 0,
        backness: 0,
        rounded: false,
        instruction:
            "Raise the front of the tongue toward the hard palate. Keep the lips unrounded."
    },

    y: {
        ipa: "y",
        height: 0,
        backness: 0,
        rounded: true,
        instruction:
            "Maintain the tongue position of i while rounding the lips."
    },

    u: {
        ipa: "u",
        height: 0,
        backness: 1,
        rounded: true,
        instruction:
            "Raise the back of the tongue and round the lips."
    },

    e: {
        ipa: "e",
        height: 0.33,
        backness: 0,
        rounded: false,
        instruction:
            "Keep the tongue toward the front, slightly lower than for i."
    },

    epsilon: {
        ipa: "ɛ",
        height: 0.67,
        backness: 0,
        rounded: false,
        instruction:
            "Lower the front of the tongue and open the jaw moderately."
    },

    gamma: {
        ipa: "ɤ",
        height: 0.33,
        backness: 1,
        rounded: false,
        instruction:
            "Raise the back of the tongue moderately while keeping the lips unrounded."
    },

    o: {
        ipa: "o",
        height: 0.33,
        backness: 1,
        rounded: true,
        instruction:
            "Raise the back of the tongue moderately and round the lips."
    },

    openO: {
        ipa: "ɔ",
        height: 0.67,
        backness: 1,
        rounded: true,
        instruction:
            "Lower the back of the tongue moderately while maintaining lip rounding."
    },

    schwa: {
        ipa: "ə",
        height: 0.5,
        backness: 0.5,
        rounded: false,
        instruction:
            "Keep the tongue near the center of the oral cavity with relaxed lips."
    },

    a: {
        ipa: "a",
        height: 1,
        backness: 0,
        rounded: false,
        instruction:
            "Lower the tongue toward the front and open the jaw."
    },

    centralA: {
        ipa: "ä",
        height: 1,
        backness: 0.5,
        rounded: false,
        instruction:
            "Keep the tongue low and central with an open jaw."
    },

    backA: {
        ipa: "ɑ",
        height: 1,
        backness: 1,
        rounded: false,
        instruction:
            "Keep the tongue low and toward the back of the mouth."
    },

    nearCloseI: {
        ipa: "ɪ",
        height: 0.17,
        backness: 0.2,
        rounded: false,
        instruction:
            "Keep the tongue high and forward, but slightly more relaxed than for i."
    },

    nearCloseU: {
        ipa: "ʊ",
        height: 0.17,
        backness: 0.8,
        rounded: true,
        instruction:
            "Keep the tongue high and toward the back with rounded lips."
    }
};


export function getVowelTarget(id) {
    return VOWEL_TARGETS[id] ?? null;
}


export function getVowelTargets() {
    return Object.entries(VOWEL_TARGETS).map(
        ([id, target]) => ({
            id,
            ...target
        })
    );
}
