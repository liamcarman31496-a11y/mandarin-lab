import {
    getAspirationContrast
} from "./contrastData.js";

import {
    speakMandarin,
    stopSpeaking
} from "./audio.js";


const selectedExamples = new Map();


function renderAirflow(aspirated) {
    const arrows = aspirated
        ? `
            <path d="M70 37 Q90 25 130 25" />
            <path d="M123 20 L130 25 L123 30" />

            <path d="M70 37 H130" />
            <path d="M123 32 L130 37 L123 42" />

            <path d="M70 37 Q90 49 130 49" />
            <path d="M123 44 L130 49 L123 54" />
        `
        : `
            <path d="M70 37 H94" />
            <path d="M88 32 L94 37 L88 42" />
        `;

    return `
        <svg
            class="contrast-airflow"
            viewBox="0 0 150 75"
            role="img"
            aria-label="${aspirated
                ? "Strong aspiration"
                : "Weak aspiration"}"
        >
            <path
                d="M20 15 Q55 10 65 34
                   Q43 30 20 29 Z"
                fill="#C98E7F"
                stroke="#A76E60"
                stroke-width="1.5"
            />

            <path
                d="M20 60 Q55 65 65 41
                   Q43 45 20 46 Z"
                fill="#C98E7F"
                stroke="#A76E60"
                stroke-width="1.5"
            />

            <g
                fill="none"
                stroke="#548EAA"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
            >
                ${arrows}
            </g>
        </svg>
    `;
}


function renderContrastSound(
    initial,
    word,
    aspirated
) {
    return `
        <div class="contrast-sound">

            <span class="contrast-initial">
                ${initial}
            </span>

            <span class="contrast-category">
                ${aspirated
                    ? "Aspirated"
                    : "Unaspirated"}
            </span>

            ${renderAirflow(aspirated)}

            <span class="hanzi contrast-hanzi">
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
                data-contrast-audio="${word.hanzi}"
                aria-label="Listen to ${word.pinyin}"
            >
                Listen
            </button>

        </div>
    `;
}


export function renderAspirationContrast(initial) {
    const contrast = getAspirationContrast(initial);

    if (!contrast) {
        return "";
    }

    const index =
        selectedExamples.get(contrast.id) ?? 0;

    const pair = contrast.examples[index];

    return `
        <section class="aspiration-contrast">

            <span class="eyebrow">
                Consonant contrast
            </span>

            <h3>Aspiration</h3>

            <p>
                These consonants share the same place
                and manner of articulation. The key
                difference is the aspiration following
                their release.
            </p>

            <div class="contrast-pair-selector">

                ${contrast.examples.map((_, i) => `
                    <button
                        class="button button-outline
                            ${i === index
                                ? "contrast-selected"
                                : ""}"
                        data-contrast-id="${contrast.id}"
                        data-contrast-example="${i}"
                        aria-pressed="${i === index}"
                    >
                        Pair ${i + 1}
                    </button>
                `).join("")}

            </div>

            <div class="contrast-comparison">

                ${renderContrastSound(
                    contrast.initials[0],
                    pair[0],
                    false
                )}

                ${renderContrastSound(
                    contrast.initials[1],
                    pair[1],
                    true
                )}

            </div>

            <div class="contrast-exercise">

                <span class="eyebrow">
                    Physical exercise
                </span>

                <p>
                    Hold a small piece of tissue paper
                    in front of your mouth. Alternate
                    between the two syllables. Look for
                    greater movement during the
                    aspirated consonant.
                </p>

            </div>

            <p class="articulation-disclaimer">
                Airflow illustrations are conceptual,
                not quantitative measurements.
                Audio is synthesized speech.
            </p>

        </section>
    `;
}


export function handleContrastClick(event) {
    const audioButton = event.target.closest(
        "[data-contrast-audio]"
    );

    if (audioButton) {
        speakMandarin(
            audioButton.dataset.contrastAudio
        ).catch(console.error);

        return "audio";
    }

    const exampleButton = event.target.closest(
        "[data-contrast-example]"
    );

    if (exampleButton) {
        stopSpeaking();

        selectedExamples.set(
            exampleButton.dataset.contrastId,
            Number(exampleButton.dataset.contrastExample)
        );

        return "render";
    }

    return null;
}


import {
    getArticulationContrast
} from "./contrastData.js";

import {
    getInitial,
    INITIAL_GROUPS
} from "./phoneticsData.js";

import {
    renderCompactArticulation
} from "./articulation/renderer.js";


function renderPlaceContrastSound(sound, word) {
    const initial = getInitial(sound);

    const group = INITIAL_GROUPS.find(
        item => item.id === initial.group
    );

    return `
        <div class="contrast-sound place-contrast-sound">

            <span class="contrast-initial">
                ${initial.pinyin}
            </span>

            <span class="place-contrast-ipa">
                [${initial.ipa}]
            </span>

            <span class="contrast-category">
                ${group.title}
            </span>

            ${renderCompactArticulation(initial)}

            <span class="hanzi contrast-hanzi"
                  lang="zh-Hans">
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
                data-contrast-audio="${word.hanzi}"
                aria-label="Listen to ${word.pinyin}"
            >
                Listen
            </button>

        </div>
    `;
}


export function renderPlaceContrast(initial) {
    const contrast = getArticulationContrast(initial);

    if (!contrast) {
        return "";
    }

    const index =
        selectedExamples.get(contrast.id) ?? 0;

    const examples = contrast.examples[index];

    return `
        <section class="aspiration-contrast place-contrast">

            <span class="eyebrow">
                Consonant contrast
            </span>

            <h3>Place of articulation</h3>

            <p>
                Compare the tongue positions of these
                ${contrast.title.toLowerCase()}.
                Pay attention to which part of the tongue
                approaches the roof of the mouth.
            </p>

            <div class="contrast-pair-selector">

                ${contrast.examples.map((_, i) => `
                    <button
                        class="button button-outline
                            ${i === index
                                ? "contrast-selected"
                                : ""}"
                        data-contrast-id="${contrast.id}"
                        data-contrast-example="${i}"
                        aria-pressed="${i === index}"
                    >
                        Set ${i + 1}
                    </button>
                `).join("")}

            </div>

            <div class="place-contrast-comparison">

                ${contrast.initials.map(
                    (sound, i) =>
                        renderPlaceContrastSound(
                            sound,
                            examples[i]
                        )
                ).join("")}

            </div>

            <div class="contrast-exercise">

                <span class="eyebrow">
                    Articulation exercise
                </span>

                <p>
                    Listen to each syllable and reproduce
                    it slowly. Alternate between the
                    three tongue positions while keeping
                    the jaw and facial muscles relaxed.
                </p>

            </div>

            <p class="articulation-disclaimer">
                These examples share the same lexical
                tone but may differ in vowel quality.
                They are not strict three-way minimal
                pairs. Audio is synthesized speech.
            </p>

        </section>
    `;
}
