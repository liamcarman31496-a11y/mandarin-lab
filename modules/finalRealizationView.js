import {
    getFinalRealizations
} from "./finalRealizations.js";

import {
    speakMandarin
} from "./audio.js";


const ORDINARY_I = {
    ipa: "i",
    title: "Ordinary vowel",
    syllables: ["yi", "mi", "li", "ji", "qi", "xi"],
    instruction:
        "Raise the front of the tongue toward the " +
        "hard palate without making contact. " +
        "Keep the lips unrounded.",
    example: {
        hanzi: "衣",
        pinyin: "yī",
        meaning: "Clothing"
    }
};


function renderRealizationCard(realization) {
    const example = realization.example;

    return `
        <div class="contrast-sound realization-sound">

            <strong class="realization-ipa">
                [${realization.ipa}]
            </strong>

            <span class="realization-category">
                ${realization.title}
            </span>

            <span class="contrast-hanzi" lang="zh-Hans">
                ${example.hanzi}
            </span>

            <span class="contrast-pinyin">
                ${example.pinyin}
            </span>

            <span class="contrast-meaning">
                ${example.meaning}
            </span>

            <button
                class="button button-outline"
                data-realization-audio="${example.hanzi}"
                aria-label="Listen to ${example.pinyin}"
            >
                Listen
            </button>

        </div>
    `;
}


function renderRealizationInstruction(realization) {
    return `
        <div class="realization-instruction">

            <strong>
                [${realization.ipa}]
                ${realization.title}
            </strong>

            <div class="realization-syllables">

                ${realization.syllables.map(syllable => `
                    <span>${syllable}</span>
                `).join("")}

            </div>

            <p>${realization.instruction}</p>

        </div>
    `;
}


export function renderFinalRealizations(final) {
    const special = getFinalRealizations(final);

    if (!special.length) {
        return "";
    }

    const realizations = [
        ORDINARY_I,

        ...special.map(realization => ({
            ...realization,
            example: realization.examples[2]
        }))
    ];

    return `
        <section class="aspiration-contrast realization-contrast">

            <span class="eyebrow">
                Context-dependent pronunciation
            </span>

            <h3>One spelling, different pronunciations</h3>

            <p>
                Written Pinyin i does not always
                represent the ordinary [i] vowel.
                Its pronunciation depends on the
                preceding initial consonant.
            </p>

            <div class="realization-comparison">

                ${realizations.map(
                    renderRealizationCard
                ).join("")}

            </div>

            ${realizations.map(
                renderRealizationInstruction
            ).join("")}

            <div class="contrast-exercise">

                <strong>Pronunciation exercise</strong>

                <p>
                    Alternate between yi, si and shi.
                    Notice how the tongue configuration
                    changes even though all three
                    syllables contain written i.
                </p>

                <p>
                    Avoid adding an English ee sound
                    after s or sh.
                </p>

            </div>

            <p
                class="realization-audio-status"
                role="status"
                aria-live="polite"
            ></p>

            <p class="articulation-disclaimer">
                IPA representations are approximate.
                Phonetic analyses of apical vowels
                vary across the literature.
                Audio uses synthesized Mandarin speech.
            </p>

        </section>
    `;
}


export function handleFinalRealizationClick(event) {
    const button = event.target.closest(
        "[data-realization-audio]"
    );

    if (!button) {
        return false;
    }

    const status = button.closest(
        ".realization-contrast"
    )?.querySelector(".realization-audio-status");

    if (status) {
        status.textContent = "";
    }

    speakMandarin(button.dataset.realizationAudio)
        .catch(error => {
            console.error(error);

            if (status) {
                status.textContent =
                    "Audio playback unavailable.";
            }
        });

    return true;
}
