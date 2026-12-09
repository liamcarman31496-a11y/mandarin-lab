import {
    FINALS,
    FINAL_FAMILIES,
    FINAL_TYPES,
    getFinal
} from "./finalsData.js";

import {
    getFinalGeometry
} from "./finalGeometry.js";

import {
    renderVowelQuadrilateral
} from "./vowelRenderer.js";

import {
    renderLipSequence
} from "./lipRenderer.js";

import {
    renderFinalAudio,
    handleFinalAudioClick
} from "./finalAudioView.js";

import {
    renderFinalSpelling
} from "./pinyinSpellingView.js";

import {
    renderNasalContrast,
    handleNasalContrastClick
} from "./nasalContrastView.js";

import {
    renderFinalRealizations,
    handleFinalRealizationClick
} from "./finalRealizationView.js";

import {
    stopSpeaking
} from "./audio.js";


let selectedFinal = "a";


function renderFinalButton(final) {
    const selected =
        selectedFinal === final.pinyin;

    return `
        <button
            class="phonetic-sound
                ${selected ? "selected" : ""}"
            data-final="${final.pinyin}"
            aria-pressed="${selected}"
            aria-label="Final ${final.pinyin}"
        >
            ${final.pinyin}
        </button>
    `;
}


function renderFinalsChart() {
    return `
        <div class="phonetic-chart-scroll">

            <table class="phonetic-chart finals-chart">

                <thead>
                    <tr>
                        <th scope="col">Final type</th>

                        ${FINAL_FAMILIES.map(family => `
                            <th scope="col">
                                <span lang="zh-Hans">
                                    ${family.hanzi}
                                </span>

                                <span class="final-family-title">
                                    ${family.title}
                                </span>
                            </th>
                        `).join("")}
                    </tr>
                </thead>

                <tbody>
                    ${FINAL_TYPES.map(type => `
                        <tr>
                            <th scope="row">
                                ${type.title}
                            </th>

                            ${FINAL_FAMILIES.map(family => {
                                const finals = FINALS.filter(
                                    final =>
                                        final.family === family.id &&
                                        final.type === type.id
                                );

                                return `
                                    <td>
                                        <div class="phonetic-cell">
                                            ${finals.map(
                                                renderFinalButton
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


function renderFinalDetails() {
    const final = getFinal(selectedFinal);
    const geometry = getFinalGeometry(selectedFinal);

    const family = FINAL_FAMILIES.find(
        item => item.id === final.family
    );

    const type = FINAL_TYPES.find(
        item => item.id === final.type
    );

    const trajectory = geometry.targets
        .map(target => target.ipa)
        .join(" → ");

    const ending = geometry.coda
        ? ` → ${geometry.coda.ipa}`
        : geometry.rhotic
            ? " + rhoticity"
            : "";

    return `
        <article class="card phonetic-detail">

            <div class="phonetic-symbol">
                ${final.pinyin}
            </div>

            <div class="phonetic-ipa">
                ${trajectory}${ending}
            </div>

            <div class="phonetic-properties">
                <span>${family.title}</span>
                <span>${type.title}</span>

                ${final.uncommon
                    ? "<span>Uncommon</span>"
                    : ""}
            </div>

            <button class="button button-outline" data-go="syllables" data-filter-final="${selectedFinal}">
                Browse syllables with ${selectedFinal}
            </button>

            ${renderFinalAudio(final.pinyin)}

            ${renderFinalRealizations(final.pinyin)}

            ${renderFinalSpelling(final.pinyin)}

            <div class="vowel-diagram">

                <span class="eyebrow">
                    Vowel position and movement
                </span>

                ${renderVowelQuadrilateral(final.pinyin)}

                <p class="articulation-disclaimer">
                    Approximate vowel targets.
                    Arrows indicate movement order,
                    not speed or duration.
                </p>

            </div>

            ${renderLipSequence(final.pinyin)}

            <h3>Articulation</h3>

            ${geometry.targets.map(target => `
                <div class="final-target-instruction">
                    <strong>[${target.ipa}]</strong>
                    <p>${target.instruction}</p>
                </div>
            `).join("")}

            ${geometry.coda ? `
                <h3>Nasal ending</h3>
                <p>${geometry.coda.instruction}</p>
            ` : ""}

            ${geometry.rhotic ? `
                <h3>Rhoticity</h3>
                <p>
                    Add an r-like resonance to the vowel.
                    Tongue configuration may vary between
                    speakers.
                </p>
            ` : ""}

            ${renderNasalContrast(final.pinyin)}

            <p class="articulation-disclaimer">
                Approximate articulatory targets.
                Actual pronunciation varies with syllable
                context and speaker.
            </p>

        </article>
    `;
}


export function renderFinals({ component } = {}) {
    if (component && getFinal(component)) {
        selectedFinal = component;
    }

    return `
        <section class="page">

            <header class="page-heading">

                <span class="eyebrow">
                    韵母 · Finals
                </span>

                <h2>Mandarin finals</h2>

                <p>
                    Explore vowels, glides and nasal endings.
                </p>

                <button
                    class="button button-outline"
                    data-go="phonetics"
                >
                    All sounds
                </button>

            </header>

            <article class="card">

                <h3>Finals chart</h3>

                <p class="muted">
                    Select a final to explore its articulation.
                </p>

                ${renderFinalsChart()}

                <p class="articulation-disclaimer">
                    Expanded Pinyin forms are shown.
                    Some finals use abbreviated spellings
                    when combined with initials.
                </p>

            </article>

            ${renderFinalDetails()}

        </section>
    `;
}


export function handleFinalsClick(event, container) {
    if (handleFinalAudioClick(event)) {
        return true;
    }

    if (handleFinalRealizationClick(event)) {
        return true;
    }

    const nasalAction = handleNasalContrastClick(event);

    if (nasalAction === "audio") {
        return true;
    }

    const button = event.target.closest("[data-final]");

    if (!button && nasalAction !== "render") {
        return false;
    }

    const final = button
        ? getFinal(button.dataset.final)
        : getFinal(selectedFinal);

    if (!final) {
        return false;
    }

    const scrollLeft = container.querySelector(
        ".phonetic-chart-scroll"
    )?.scrollLeft ?? 0;

    stopSpeaking();

    selectedFinal = final.pinyin;

    container.innerHTML = renderFinals();

    const chart = container.querySelector(
        ".phonetic-chart-scroll"
    );

    if (chart) {
        chart.scrollLeft = scrollLeft;
    }

    return true;
}
