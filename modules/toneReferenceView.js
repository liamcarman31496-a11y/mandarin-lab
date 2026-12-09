import { speakMandarin, stopSpeaking } from "./audio.js";
import { TONE_REFERENCE, TONE_PAIRS, SANDHI_DEMOS, markedReading, pitchSegments, pairPattern } from "./toneReferenceData.js";

const lexical = [1, 2, 3, 4];
const neutralCues = [
    "After tone 1 it is often mid-low.", "After tone 2 it is often mid-range.",
    "After a low third tone it is often relatively high.", "After tone 4 it is often low."
];

export function renderPitchContour(pattern) {
    let start = 61;
    const segments = pitchSegments(pattern);
    const scale = 246 / segments.reduce((total, segment) => total + segment.duration, 0);
    const paths = segments.map(({ points, duration }, index) => {
        const width = scale * duration;
        const coordinates = points.map((pitch, point) =>
            `${start + (width - 8) * point / (points.length - 1)},${112 - pitch * 17}`
        ).join(" ");
        const number = segments.length > 1
            ? `<text x="${start + width / 2}" y="115" text-anchor="middle">${index + 1}</text>`
            : "";
        start += width;
        return `<polyline class="tone-line" points="${coordinates}"/>${number}`;
    });
    return `<svg class="tone-contour" viewBox="0 0 320 124" role="img"
        aria-label="Schematic relative pitch from left to right">
        <text x="8" y="30">High</text><text x="8" y="99">Low</text>
        ${lexical.concat(5).map(pitch => {
            const y = 112 - pitch * 17;
            return `<line class="tone-gridline" x1="58" x2="307" y1="${y}" y2="${y}"/>`;
        }).join("")}
        ${paths.join("")}
    </svg>`;
}

function buttons(items, attribute, active) {
    return items.map(([id, label]) =>
        `<button class="button button-outline" data-${attribute}="${id}" aria-pressed="${id === active}">${label}</button>`
    ).join("");
}

function example({ hanzi, readings, meaning }, surface = "") {
    return `<div class="tone-example">
        <strong lang="zh-Hans">${hanzi}</strong>
        <div>${markedReading(readings)} · ${meaning}
        ${surface ? `<br><span class="muted">Surface · ${surface}</span>` : ""}</div>
        <button class="button button-outline" data-tone-audio="${hanzi}" aria-label="Play ${hanzi}">Play</button>
        <span class="muted" data-tone-status role="status"></span>
    </div>`;
}

export function renderTones() {
    return `<section class="page tone-page">
        <header class="page-heading"><span class="eyebrow">声调 · Tones</span><h2>Mandarin tones</h2>
            <p>Lexical tone identifies a syllable’s dictionary reading. Surface pitch varies in connected speech.</p>
            <div class="phonetics-actions"><button class="button button-outline" data-go="phonetics">All sounds</button>
            <button class="button button-outline" data-go="syllables">Syllable chart</button>
            <button class="button button-outline" data-go="listening">Listening Lab</button></div>
        </header>
        <p class="muted">Diagrams show schematic relative pitch over time. They use teaching illustrations rather than acoustic measurements. Playback uses provisional browser speech.</p>
        <article class="card"><h3>Explore a tone</h3>
            <div class="phonetics-actions" data-tone-tabs></div><div data-tone-panel></div>
        </article>
        <article class="card"><h3>Tone pairs</h3>
            <p class="muted">Rows show the first lexical tone. Columns show the second.</p>
            <table class="tone-matrix"><thead><tr><th scope="col">First</th>${lexical.map(n => `<th scope="col">${n}</th>`).join("")}
            </tr></thead><tbody>${lexical.map(first => `<tr><th scope="row">${first}</th>${lexical.map(second =>
                `<td><button class="button button-outline" data-tone-pair="${first}${second}"
                aria-label="Tone ${first} then tone ${second}" aria-pressed="false">${first}–${second}</button></td>`
            ).join("")}</tr>`).join("")}</tbody></table>
            <h4>Second syllable neutral</h4><div class="phonetics-actions">${buttons(
                lexical.map(n => [`${n}5`, `${n}–N`]), "tone-pair", ""
            )}</div><div data-pair-panel></div>
        </article>
        <article class="card"><h3>Tone changes in phrases</h3>
            <div class="phonetics-actions" data-sandhi-tabs></div>
            <div data-sandhi-panel></div>
        </article>
    </section>`;
}

export function mountTones(container) {
    const page = container.querySelector(".tone-page");
    const tonePanel = page.querySelector("[data-tone-panel]");
    const pairPanel = page.querySelector("[data-pair-panel]");
    const sandhiPanel = page.querySelector("[data-sandhi-panel]");
    let status;
    let playingButton;
    let playback = 0;
    let tone = 1;
    let neutralAfter = 1;
    let demo = SANDHI_DEMOS[0];
    let demoCase = 0;

    function pressed(attribute, value) {
        page.querySelectorAll(`[data-${attribute}]`).forEach(button =>
            button.setAttribute("aria-pressed", String(button.getAttribute(`data-${attribute}`) === String(value)))
        );
    }

    function showTone() {
        const entry = TONE_REFERENCE[tone - 1];
        pressed("tone-single", tone);
        tonePanel.innerHTML = `<h4>${entry.label}</h4><p>${entry.cue}</p>
            ${tone === 5 ? `<label>Preceding tone <select data-neutral-after>
                ${lexical.map(n => `<option ${n === neutralAfter ? "selected" : ""}>${n}</option>`).join("")}
            </select></label><p>${neutralCues[neutralAfter - 1]} The shorter segment shows reduced duration.</p>` : ""}
            ${renderPitchContour(tone === 5 ? pairPattern(neutralAfter, 5) : [tone])}
            ${tone === 5 ? example(TONE_PAIRS[`${neutralAfter}5`]) :
                entry.examples.map(([hanzi, pinyin, meaning]) =>
                    example({ hanzi, readings: pinyin.split(" "), meaning })).join("")}`;
    }

    function showPair(key) {
        const [first, second] = Array.from(key, Number);
        const pattern = pairPattern(first, second);
        const note = first === 3
            ? second === 3 ? "The first syllable rises in this close pair." : "The first syllable stays low."
            : "Compare the two syllables in sequence.";
        pressed("tone-pair", key);
        pairPanel.innerHTML = `<h4>${first} + ${second === 5 ? "neutral" : second}</h4>
            <p>${note} ${second === 5 ? neutralCues[first - 1] : ""}</p>
            ${example(TONE_PAIRS[key])}${renderPitchContour(pattern)}`;
    }

    function showCase() {
        const entry = demo.cases[demoCase];
        pressed("sandhi-case", demoCase);
        const host = sandhiPanel.querySelector("[data-sandhi-example]");
        host.innerHTML = example(entry, entry.surface) + renderPitchContour(entry.pattern);
    }

    function showDemo() {
        pressed("sandhi-demo", demo.id);
        sandhiPanel.innerHTML = `<p>${demo.explanation}</p><div class="phonetics-actions">
            ${buttons(demo.cases.map((entry, index) => [index, entry.label]), "sandhi-case", demoCase)}
            </div><div data-sandhi-example></div>`;
        showCase();
    }

    function cancelPlayback() {
        playback++;
        stopSpeaking();
        if (status) status.textContent = "";
        if (playingButton) {
            playingButton.textContent = "Play";
            playingButton.setAttribute("aria-label", `Play ${playingButton.dataset.toneAudio}`);
            playingButton = null;
        }
    }

    page.querySelector("[data-tone-tabs]").innerHTML =
        buttons(TONE_REFERENCE.map(entry => [entry.number, entry.number === 5 ? "Neutral" : `Tone ${entry.number}`]), "tone-single", tone);
    page.querySelector("[data-sandhi-tabs]").innerHTML =
        buttons(SANDHI_DEMOS.map(entry => [entry.id, entry.title]), "sandhi-demo", demo.id);
    showTone();
    showPair("11");
    showDemo();

    page.addEventListener("change", event => {
        if (event.target.matches("[data-neutral-after]")) {
            cancelPlayback();
            neutralAfter = Number(event.target.value);
            showTone();
            tonePanel.querySelector("[data-neutral-after]").focus({ preventScroll: true });
        }
    });

    page.addEventListener("click", async event => {
        const button = event.target.closest("button");
        if (!button || button.hasAttribute("data-go")) return;
        const { toneSingle, tonePair, sandhiDemo, sandhiCase, toneAudio } = button.dataset;
        const stopping = button === playingButton;
        cancelPlayback();
        if (stopping) return;
        if (toneSingle) {
            tone = Number(toneSingle);
            showTone();
        } else if (tonePair) {
            showPair(tonePair);
        } else if (sandhiDemo) {
            demo = SANDHI_DEMOS.find(entry => entry.id === sandhiDemo);
            demoCase = 0;
            showDemo();
        } else if (sandhiCase !== undefined) {
            demoCase = Number(sandhiCase);
            showCase();
        } else if (toneAudio) {
            const request = playback;
            status = button.nextElementSibling;
            playingButton = button;
            button.textContent = "Stop";
            button.setAttribute("aria-label", `Stop ${toneAudio}`);
            status.textContent = "Playing browser speech…";
            try {
                await speakMandarin(toneAudio);
                if (page.isConnected && request === playback) cancelPlayback();
            } catch (error) {
                if (page.isConnected && request === playback) {
                    cancelPlayback();
                    status.textContent = error.message;
                }
            }
        }
    });
    return cancelPlayback;
}
