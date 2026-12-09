import {
    getFinalAudio
} from "./finalAudioData.js";

import {
    speakMandarin
} from "./audio.js";


function renderAudioExample(example, label) {
    return `
        <div class="final-audio-example">

            <span class="eyebrow">
                ${label}
            </span>

            <span
                class="final-audio-hanzi"
                lang="zh-Hans"
            >
                ${example.hanzi}
            </span>

            <span class="final-audio-pinyin">
                ${example.pinyin}
            </span>

            <span class="final-audio-meaning">
                ${example.meaning}
            </span>

            <div class="final-audio-controls">

                <button
                    class="button button-outline"
                    data-final-audio="${example.audio.text}"
                    data-final-audio-rate="1"
                    aria-label="Listen to ${example.pinyin}"
                >
                    Listen
                </button>

                <button
                    class="button button-outline"
                    data-final-audio="${example.audio.text}"
                    data-final-audio-rate="0.65"
                    aria-label="Listen slowly to ${example.pinyin}"
                >
                    Slow playback
                </button>

            </div>

        </div>
    `;
}


export function renderFinalAudio(pinyin) {
    const data = getFinalAudio(pinyin);

    if (!data) {
        return `
            <section class="final-audio-section">

                <h3>Pronunciation examples</h3>

                <p class="muted">
                    Audio is not yet available
                    for this final.
                </p>

            </section>
        `;
    }

    return `
        <section class="final-audio-section">

            <h3>Pronunciation examples</h3>

            <div class="final-audio-comparison">

                ${renderAudioExample(
                    data.reference,
                    "Reference syllable"
                )}

                ${renderAudioExample(
                    data.vocabulary,
                    "Vocabulary example"
                )}

            </div>

            <p
                class="final-audio-status"
                role="status"
                aria-live="polite"
            ></p>

            <p class="articulation-disclaimer">
                Synthesized Mandarin speech.
                Listen to the complete syllable
                and focus on the selected final.
            </p>

        </section>
    `;
}


export function handleFinalAudioClick(event) {
    const button = event.target.closest(
        "[data-final-audio]"
    );

    if (!button) {
        return false;
    }

    const text = button.dataset.finalAudio;

    const rate = Number(
        button.dataset.finalAudioRate
    );

    const status = button.closest(
        ".final-audio-section"
    )?.querySelector(".final-audio-status");

    if (status) {
        status.textContent = "";
    }

    speakMandarin(text, { rate })
        .catch(error => {
            console.error(error);

            if (status) {
                status.textContent =
                    "Audio playback unavailable.";
            }
        });

    return true;
}
