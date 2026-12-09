import { parsePinyin } from "./pinyinNormalization.js";

import {
    getTonalAttestation
} from "./toneAttestation.js";


export const PRONUNCIATION_EXAMPLES_VERSION = 1;


const DATA_URL = new URL(
    "../reference/cedict/pronunciationExamples.json",
    import.meta.url
);


let libraryPromise = null;


async function loadLibrary() {
    if (!libraryPromise) {
        libraryPromise = fetch(DATA_URL)
            .then(response => {
                if (response.status === 404) {
                    const error = new Error("This build does not include the optional pronunciation examples.");
                    error.code = "examples-not-included";
                    throw error;
                }
                if (!response.ok) {
                    throw new Error(
                        `Pronunciation library: HTTP ${response.status}`
                    );
                }

                return response.json();
            })
            .then(data => {
                if (
                    data.schemaVersion !==
                        PRONUNCIATION_EXAMPLES_VERSION ||
                    !data.records ||
                    !data.source ||
                    !data.statistics ||
                    !data.selection
                ) {
                    throw new Error(
                        "Invalid pronunciation example library"
                    );
                }

                return data;
            })
            .catch(error => {
                libraryPromise = null;
                throw error;
            });
    }

    return libraryPromise;
}


function decorateExample(example, category) {
    const tokens = example.numbered.split(" ");
    const characters = Array.from(example.hanzi);

    const syllables = tokens.map((token, index) => {
        const hanzi = characters[index];
        const target = index === example.targetIndex;
        // CC-CEDICT uses r5 for a rhotic suffix written 儿.
        const erhua = !target && index === tokens.length - 1 &&
            token === "r5" && (hanzi === "儿" || hanzi === "兒");
        const parsed = parsePinyin(token);

        return {
            hanzi,
            numbered: token,
            marked: erhua ? "r" : parsed?.marked ?? token,
            tone: parsed?.tone ?? null,
            target,
            erhua,
            unparsed: !parsed && !erhua
        };
    });

    return {
        ...example,
        category,
        marked: syllables
            .map(syllable => syllable.marked)
            .join(" "),
        syllables
    };
}


export async function getPronunciationExamples(input) {
    const parsed = parsePinyin(input);

    if (!parsed || !parsed.toneSpecified) {
        return null;
    }

    const attestation = await getTonalAttestation(
        parsed.numbered
    );

    if (!attestation) {
        return null;
    }

    if (!attestation.attested) {
        return {
            numbered: parsed.numbered,
            marked: parsed.marked,
            tone: parsed.tone,
            attested: false,
            status: "unattested",
            preferredExampleType: null,
            characters: [],
            contextual: []
        };
    }

    const library = await loadLibrary();

    const record = library.records[parsed.numbered];

    if (!record) {
        throw new Error(
            `Missing attested form: ${parsed.numbered}`
        );
    }

    return {
        ...record,
        marked: parsed.marked,

        characters: record.characters.map(
            example => decorateExample(
                example,
                "character"
            )
        ),

        contextual: record.contextual.map(
            example => decorateExample(
                example,
                "contextual"
            )
        )
    };
}


export async function getCharacterExamples(input) {
    const record = await getPronunciationExamples(input);

    return record?.characters ?? [];
}


export async function getContextualExamples(input) {
    const record = await getPronunciationExamples(input);

    return record?.contextual ?? [];
}


export async function getTTSCandidates(input) {
    const record = await getPronunciationExamples(input);

    if (!record) {
        return [];
    }

    const ordered = (
        record.preferredExampleType === "contextual"
    )
        ? [...record.contextual, ...record.characters]
        : [...record.characters, ...record.contextual];

    return ordered.filter(
        example => example.audio.eligible
    );
}


export async function getPreferredPronunciationExample(
    input,
    { requireTTS = false } = {}
) {
    const record = await getPronunciationExamples(input);

    if (!record || !record.preferredExampleType) {
        return null;
    }

    const ordered = (
        record.preferredExampleType === "contextual"
    )
        ? [...record.contextual, ...record.characters]
        : [...record.characters, ...record.contextual];

    if (requireTTS) {
        return ordered.find(
            example => example.audio.eligible
        ) ?? null;
    }

    return ordered[0] ?? null;
}


export async function getPronunciationExampleSource() {
    const library = await loadLibrary();

    return library.source;
}


export async function getPronunciationExampleStatistics() {
    const library = await loadLibrary();

    return library.statistics;
}
