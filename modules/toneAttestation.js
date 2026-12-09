import {
    getSyllable
} from "./syllables.js";

import {
    getTonalForms,
    getTone
} from "./pinyinTones.js";

import {
    parsePinyin
} from "./pinyinNormalization.js";


export const TONE_ATTESTATION_VERSION = 1;


const DATA_URL = new URL(
    "../data/toneAttestation.json",
    import.meta.url
);


let datasetPromise = null;


export function loadToneAttestation() {
    if (!datasetPromise) {
        datasetPromise = fetch(DATA_URL)
            .then(response => {
                if (!response.ok) {
                    throw new Error(
                        `Tone dataset: HTTP ${response.status}`
                    );
                }

                return response.json();
            })
            .then(dataset => {
                if (
                    dataset.schemaVersion !== 1 ||
                    !dataset.records ||
                    !dataset.source ||
                    !dataset.statistics
                ) {
                    throw new Error(
                        "Invalid tone attestation dataset"
                    );
                }

                return dataset;
            })
            .catch(error => {
                datasetPromise = null;
                throw error;
            });
    }

    return datasetPromise;
}


export async function getSyllableToneAttestation(
    pinyin
) {
    const syllable = getSyllable(pinyin);

    if (!syllable) {
        return null;
    }

    const dataset = await loadToneAttestation();

    const counts = dataset.records[syllable.pinyin];

    if (!counts) {
        throw new Error(
            `Missing attestation record: ${syllable.pinyin}`
        );
    }

    const forms = getTonalForms(syllable.pinyin)
        .map(form => {
            const tokenCount = counts[form.tone];

            if (
                !Number.isInteger(tokenCount) ||
                tokenCount < 0
            ) {
                throw new Error(
                    `Invalid count: ${form.numbered}`
                );
            }

            return {
                ...form,

                toneName: getTone(form.tone).name,

                attested: tokenCount > 0,

                tokenCount
            };
        });

    const attestedForms = forms.filter(
        form => form.attested
    );

    return {
        syllable,

        forms,

        attestedForms,

        unattestedForms: forms.filter(
            form => !form.attested
        ),

        attestedToneCount: attestedForms.length,

        totalTokenCount: forms.reduce(
            (sum, form) => sum + form.tokenCount,
            0
        )
    };
}


export async function getTonalAttestation(input) {
    const parsed = parsePinyin(input);

    if (!parsed || !parsed.toneSpecified) {
        return null;
    }

    const result = await getSyllableToneAttestation(
        parsed.base
    );

    return result.forms.find(
        form => form.tone === parsed.tone
    ) ?? null;
}


export async function isToneAttested(input) {
    const result = await getTonalAttestation(input);

    return result?.attested ?? null;
}


export async function getToneAttestationSource() {
    const dataset = await loadToneAttestation();

    return dataset.source;
}


export async function getToneAttestationStatistics() {
    const dataset = await loadToneAttestation();

    return dataset.statistics;
}
