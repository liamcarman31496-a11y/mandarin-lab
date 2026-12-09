import {
    renderAspirationContrast,
    renderPlaceContrast,
    handleContrastClick
} from "./contrastView.js";

import {
    renderArticulation
} from "./articulation/renderer.js";

import {
    speakMandarin,
    stopSpeaking
} from "./audio.js";

import {
    INITIALS,
    INITIAL_GROUPS,
    ASPIRATION_PAIRS,
    PLACE_CONTRASTS,
    getInitial
} from "./phoneticsData.js";


const COLUMNS = [
    {
        id: "stop",
        title: "Stop",
        manners: ["stop"]
    },
    {
        id: "affricate",
        title: "Affricate",
        manners: ["affricate"]
    },
    {
        id: "fricative",
        title: "Fricative",
        manners: [
            "fricative",
            "fricative or approximant"
        ]
    },
    {
        id: "nasal",
        title: "Nasal",
        manners: ["nasal"]
    },
    {
        id: "approximant",
        title: "Approximant",
        manners: [
            "lateral approximant",
            "fricative or approximant"
        ]
    }
];


let selectedInitial = "b";
let notation = "pinyin";


function renderSoundButton(initial) {
    const selected =
        initial.pinyin === selectedInitial;

    return `
        <button
            class="phonetic-sound ${selected ? "selected" : ""}"
            data-initial="${initial.pinyin}"
            aria-pressed="${selected}"
            aria-label="Initial ${initial.pinyin}"
        >
            ${notation === "ipa"
                ? initial.ipa
                : initial.pinyin}
        </button>
    `;
}


function renderChart() {
    return `
        <div class="phonetic-chart-scroll">
            <table class="phonetic-chart">
                <thead>
                    <tr>
                        <th scope="col">Place</th>

                        ${COLUMNS.map(column => `
                            <th scope="col">
                                ${column.title}
                            </th>
                        `).join("")}
                    </tr>
                </thead>

                <tbody>
                    ${INITIAL_GROUPS.map(group => `
                        <tr>
                            <th scope="row">
                                ${group.title}
                            </th>

                            ${COLUMNS.map(column => {
                                const sounds = INITIALS.filter(
                                    initial =>
                                        initial.group === group.id &&
                                        column.manners.includes(
                                            initial.manner
                                        )
                                );

                                return `
                                    <td>
                                        <div class="phonetic-cell">
                                            ${sounds.map(
                                                renderSoundButton
                                            ).join("")}
                                        </div>
                                    </td>
                                `;
                            }).join("")}
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}


function renderDetails() {
    const initial = getInitial(selectedInitial);

    const group = INITIAL_GROUPS.find(
        item => item.id === initial.group
    );

    const aspirationPair = ASPIRATION_PAIRS.find(
        pair => pair.includes(initial.pinyin)
    );

    const placeContrast = PLACE_CONTRASTS.find(
        contrast => contrast.includes(initial.pinyin)
    );

    return `
        <article class="card phonetic-detail">
            <span class="eyebrow">
                Selected initial
            </span>

            <div class="phonetic-detail-symbol">
                ${initial.pinyin}
            </div>

            <div class="phonetic-ipa">
                [${initial.ipa}]
            </div>

            <div class="phonetic-properties">
                <span>${group.title}</span>
                <span>${initial.manner}</span>

                ${initial.aspirated !== null ? `
                    <span>
                        ${initial.aspirated
                            ? "Aspirated"
                            : "Unaspirated"}
                    </span>
                ` : ""}
            </div>

            <button class="button button-outline" data-go="syllables" data-filter-initial="${selectedInitial}">
                Browse syllables with ${selectedInitial}
            </button>

            <h3>How to pronounce it</h3>

            <p>${initial.instruction}</p>

            <h3>Articulation anatomy</h3>

            ${renderArticulation(initial)}

            <h3>English comparison</h3>

            <p>${initial.englishCue}</p>

            <div class="phonetic-word">
                <div class="hanzi" lang="zh-Hans">
                    ${initial.example.hanzi}
                </div>

                <div class="pinyin">
                    ${initial.example.pinyin}
                </div>

                <p>${initial.example.meaning}</p>

                <button
                    class="audio-button"
                    data-initial-audio="${initial.pinyin}"
                    aria-label="Listen to ${initial.example.pinyin}"
                >
                    <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        aria-hidden="true"
                    >
                        <path d="M11 5 6 9H3v6h3l5 4V5Z"/>
                        <path d="M15.5 8.5a5 5 0 0 1 0 7"/>
                        <path d="M18.5 5.5a9 9 0 0 1 0 13"/>
                    </svg>
                </button>
            </div>

            ${aspirationPair ? `
                <h3>Aspiration contrast</h3>

                <div class="phonetic-contrast">
                    ${aspirationPair.map(
                        sound => renderSoundButton(
                            getInitial(sound)
                        )
                    ).join("")}
                </div>
            ` : ""}

            ${renderAspirationContrast(initial.pinyin)}

            ${placeContrast ? `
                <h3>Place-of-articulation contrast</h3>

                <div class="phonetic-contrast">
                    ${placeContrast.map(
                        sound => renderSoundButton(
                            getInitial(sound)
                        )
                    ).join("")}
                </div>
            ` : ""}

            ${renderPlaceContrast(initial.pinyin)}
        </article>
    `;
}


export function renderInitials({ component } = {}) {
    if (component && getInitial(component)) {
        selectedInitial = component;
    }

    return `
        <section class="page">
            <div class="page-heading">
                <span class="eyebrow">
                    声母 · Initials
                </span>

                <h2>Mandarin consonants</h2>

                <p>
                    Explore the 21 consonant initials
                    by place and manner of articulation.
                </p>
            </div>

            <button
                class="button button-outline"
                data-go="phonetics"
            >
                ← All sounds
            </button>

            <article class="card">
                <div class="section-heading">
                    <h3>Consonant chart</h3>
                </div>

                <div class="phonetic-notation">
                    <button
                        class="button ${
                            notation === "pinyin"
                                ? "button-primary"
                                : "button-outline"
                        }"
                        data-notation="pinyin"
                        aria-pressed="${notation === "pinyin"}"
                    >
                        Pinyin
                    </button>

                    <button
                        class="button ${
                            notation === "ipa"
                                ? "button-primary"
                                : "button-outline"
                        }"
                        data-notation="ipa"
                        aria-pressed="${notation === "ipa"}"
                    >
                        IPA
                    </button>
                </div>

                ${renderChart()}

                <p class="muted">
                    Select a consonant to explore its
                    pronunciation. Mandarin r appears
                    in two columns because its realization
                    can vary.
                </p>
            </article>

            ${renderDetails()}
        </section>
    `;
}


export function handleInitialsClick(event, container) {
    const contrastAction = handleContrastClick(event);

    if (contrastAction === "audio") {
        return true;
    }

    const audio = event.target.closest("[data-initial-audio]");

    if (audio) {
        const initial = getInitial(audio.dataset.initialAudio);

        if (initial) {
            speakMandarin(initial.example.hanzi)
                .catch(error => {
                    console.error("Initial audio failed:", error);
                });
        }

        return true;
    }

    const sound = event.target.closest("[data-initial]");
    const mode = event.target.closest("[data-notation]");

    if (contrastAction === "render") {
        // Preserve the current initial and notation.

    } else if (sound && getInitial(sound.dataset.initial)) {
        selectedInitial = sound.dataset.initial;

    } else if (
        mode &&
        ["pinyin", "ipa"].includes(mode.dataset.notation)
    ) {
        notation = mode.dataset.notation;

    } else {
        return false;
    }

    stopSpeaking();

    const scrollPosition =
        container.querySelector(".phonetic-chart-scroll")
            ?.scrollLeft ?? 0;

    container.innerHTML = renderInitials();

    const chart =
        container.querySelector(".phonetic-chart-scroll");

    if (chart) {
        chart.scrollLeft = scrollPosition;
    }

    return true;
}
