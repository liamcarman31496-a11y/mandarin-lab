import {
    getNasalContrast,
    getNasalContrastById
} from "./nasalContrastData.js";

import {
    getFinalGeometry
} from "./finalGeometry.js";

import {
    renderNasalClosure
} from "./articulation/renderer.js";

import {
    speakMandarin,
    stopSpeaking
} from "./audio.js";


const selectedExamples = new Map();


function renderNasalSound(final, word) {
    const geometry = getFinalGeometry(final);
    const coda = geometry.coda;

    return `
        <div class="contrast-sound nasal-contrast-sound">

            <strong class="contrast-initial">
                ${final}
            </strong>

            <span class="contrast-category">
                ${coda.place} [${coda.ipa}]
            </span>

            ${renderNasalClosure(coda.ipa)}

            <div class="nasal-closure-description">
                <span class="eyebrow">
                    Active articulator
                </span>

                <strong>${coda.articulator}</strong>

                <span class="eyebrow">
                    Contact region
                </span>

                <strong>${coda.target}</strong>
            </div>

            <span
                class="contrast-hanzi"
                lang="zh-Hans"
            >
                ${word.hanzi}
            </span>

            <span class="contrast-pinyin">
                ${word.pinyin}
            </span>

            <span class="contrast-meaning">
                ${word.meaning}
            </span>

            <button
                class="button button-outline"
                data-nasal-audio="${word.hanzi}"
                aria-label="Listen to ${word.pinyin}"
            >
                Listen
            </button>

        </div>
    `;
}


export function renderNasalContrast(final) {
    const contrast = getNasalContrast(final);

    if (!contrast) {
        return "";
    }

    const index =
        selectedExamples.get(contrast.id) ?? 0;

    const pair = contrast.examples[index];

    return `
        <section class="aspiration-contrast nasal-contrast">

            <span class="eyebrow">
                Final contrast
            </span>

            <h3>Front and back nasal endings</h3>

            <p>
                Compare the vowel quality and tongue
                placement of these two finals.
            </p>

            <div class="contrast-pair-selector">

                ${contrast.examples.map((_, i) => `
                    <button
                        class="button button-outline
                            ${i === index
                                ? "contrast-selected"
                                : ""}"
                        data-nasal-contrast="${contrast.id}"
                        data-nasal-example="${i}"
                        aria-pressed="${i === index}"
                    >
                        Pair ${i + 1}
                    </button>
                `).join("")}

            </div>

            <div class="contrast-comparison">

                ${pair.map((word, i) =>
                    renderNasalSound(
                        contrast.finals[i],
                        word
                    )
                ).join("")}

            </div>

            <div class="contrast-exercise">

                <strong>Pronunciation exercise</strong>

                <p>
                    Listen to both syllables.
                    Alternate between them slowly,
                    paying attention to the vowel
                    and the final tongue position.
                </p>

                <p>
                    For -n, bring the tongue tip or
                    blade to the alveolar ridge.
                    For -ng, raise the back of the
                    tongue toward the soft palate.
                </p>

                <p>
                    Allow air to pass through the nose
                    during both nasal endings.
                </p>

            </div>

            <p
                class="nasal-audio-status"
                role="status"
                aria-live="polite"
            ></p>

            <p class="articulation-disclaimer">
                Matched initial consonants and tones.
                Vowel quality may also differ.
                Audio uses synthesized Mandarin speech.
            </p>

        </section>
    `;
}


export function handleNasalContrastClick(event) {
    const audio = event.target.closest(
        "[data-nasal-audio]"
    );

    if (audio) {
        const status = audio.closest(
            ".nasal-contrast"
        )?.querySelector(".nasal-audio-status");

        if (status) {
            status.textContent = "";
        }

        speakMandarin(audio.dataset.nasalAudio)
            .catch(error => {
                console.error(error);

                if (status) {
                    status.textContent =
                        "Audio playback unavailable.";
                }
            });

        return "audio";
    }

    const button = event.target.closest(
        "[data-nasal-example]"
    );

    if (!button) {
        return null;
    }

    const contrast = getNasalContrastById(
        button.dataset.nasalContrast
    );

    const index = Number(
        button.dataset.nasalExample
    );

    if (
        !contrast ||
        !Number.isInteger(index) ||
        index < 0 ||
        index >= contrast.examples.length
    ) {
        return null;
    }

    stopSpeaking();

    selectedExamples.set(
        contrast.id,
        index
    );

    return "render";
}
