import { INITIALS } from "./phoneticsData.js";
import { FINALS } from "./finalsData.js";
import { getSyllables, getSyllableByComponents, getSyllableDetails } from "./syllables.js";
import { parsePinyin } from "./pinyinNormalization.js";
import { getSyllableToneAttestation } from "./toneAttestation.js";
import { getPronunciationExamples } from "./pronunciationExamples.js";
import { speakMandarin, stopSpeaking } from "./audio.js";

const initials = ["", ...INITIALS.map(initial => initial.pinyin)];
const finals = FINALS.map(final => final.pinyin);
const main = getSyllables();
const extended = getSyllables({ includeExtended: true }).filter(syllable => syllable.extended);
const all = [...main, ...extended];
const any = "any";

let selectedSyllable = "ma";
let selectedTone = null;
let filters = { search: "", initial: any, final: any };
let activePage;

const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHTML = value => String(value).replace(/[&<>"']/g, character => entities[character]);

function syllableButton(syllable) {
    const selected = syllable.pinyin === selectedSyllable;
    return `<button type="button" class="phonetic-sound syllable-button ${selected ? "selected" : ""}"
        data-syllable="${syllable.pinyin}" aria-pressed="${selected}">${syllable.pinyin}</button>`;
}

export function renderSyllableChart(matches = main) {
    const included = new Set(matches.map(syllable => syllable.pinyin));
    const rows = initials.filter(initial => filters.initial === any || filters.initial === initial);
    const columns = finals.filter(final => filters.final === any || filters.final === final);
    return `
        <div class="phonetic-chart-scroll syllable-chart-scroll" tabindex="0" role="region"
            aria-label="Mandarin initial and final combinations">
            <table class="phonetic-chart syllable-chart">
                <thead><tr><th scope="col">Initial</th>
                    ${columns.map(final => `<th scope="col">${final}</th>`).join("")}
                </tr></thead>
                <tbody>${rows.map(initial => `
                    <tr><th scope="row">${initial || "∅"}</th>
                        ${columns.map(final => {
                            const syllable = getSyllableByComponents(initial, final);
                            return syllable && !syllable.extended && included.has(syllable.pinyin)
                                ? `<td>${syllableButton(syllable)}</td>`
                                : '<td class="syllable-empty"><span aria-hidden="true">—</span></td>';
                        }).join("")}
                    </tr>`).join("")}
                </tbody>
            </table>
        </div>`;
}

function matchingSyllables(parsed) {
    const prefix = filters.search.trim().toLowerCase()
        .replace(/u:|v/g, "ü").normalize("NFC");
    return all.filter(syllable =>
        (filters.initial === any || syllable.initial === filters.initial) &&
        (filters.final === any || syllable.final === filters.final) &&
        (parsed ? syllable.pinyin === parsed.base : syllable.pinyin.startsWith(prefix))
    );
}

function renderBrowse(page, matches) {
    const chart = page.querySelector(".syllable-chart-host");
    const previous = chart.querySelector(".syllable-chart-scroll");
    const scroll = previous ? [previous.scrollLeft, previous.scrollTop] : [0, 0];
    const mainMatches = matches.filter(syllable => !syllable.extended);
    const extendedMatches = matches.filter(syllable => syllable.extended);
    chart.hidden = !mainMatches.length;
    chart.innerHTML = renderSyllableChart(mainMatches);
    const region = chart.querySelector(".syllable-chart-scroll");
    [region.scrollLeft, region.scrollTop] = scroll;
    const compact = page.querySelector(".syllable-compact");
    const compactScroll = compact.scrollTop;
    compact.innerHTML = mainMatches.map(syllableButton).join("");
    compact.scrollTop = compactScroll;
    const extra = page.querySelector(".syllable-extended");
    extra.hidden = !extendedMatches.length;
    extra.querySelector(".syllable-buttons").innerHTML = extendedMatches.map(syllableButton).join("");
    page.querySelector(".syllable-result-count").textContent = matches.length
        ? `${mainMatches.length} main · ${extendedMatches.length} extended`
        : "No matching syllables.";
}

function options(values, label, selected) {
    return [any, ...values].map(value =>
        `<option value="${value}" ${value === selected ? "selected" : ""}>${
            value === any ? label : value || "∅ No initial"
        }</option>`
    ).join("");
}

export function renderSyllables({ initial, final } = {}) {
    if (initials.includes(initial) || finals.includes(final)) {
        filters = {
            search: "",
            initial: initials.includes(initial) ? initial : any,
            final: finals.includes(final) ? final : any
        };
        selectedTone = null;
        selectedSyllable = matchingSyllables(null)[0]?.pinyin ?? "ma";
    }
    return `
        <section class="page syllables-page">
            <header class="page-heading">
                <span class="eyebrow">音节 · Syllables</span>
                <h2>Mandarin syllables</h2>
                <div class="phonetics-actions">
                    <button class="button button-outline" data-go="phonetics">All sounds</button>
                    <button class="button button-outline" data-go="tones">Tone explorer</button>
                </div>
            </header>
            <article class="card">
                <h3>Browse syllables</h3>
                <div class="syllable-filters">
                    <label>Pinyin <input type="search" data-syllable-filter="search"
                        value="${escapeHTML(filters.search)}" placeholder="e.g. xue, xué, xue2"
                        autocomplete="off" autocapitalize="none" spellcheck="false"></label>
                    <label>Initial <select data-syllable-filter="initial">${options(initials, "All initials", filters.initial)}</select></label>
                    <label>Final <select data-syllable-filter="final">${options(finals, "All finals", filters.final)}</select></label>
                    <button class="button button-outline" data-syllable-reset>Clear filters</button>
                </div>
                <div class="syllable-browse-status">
                    <p class="syllable-result-count muted" role="status"></p>
                    <button class="button button-outline" data-syllable-details></button>
                </div>
                <div class="syllable-chart-host"></div>
                <div class="syllable-compact syllable-buttons" aria-label="Main syllables"></div>
                <p class="syllable-chart-note muted">∅ means no initial. Column headings use expanded finals. Cells use standard Pinyin.</p>
                <section class="syllable-extended">
                    <h4>Extended syllables</h4>
                    <p class="muted">Dictionary-documented forms with provisional classifications.</p>
                    <div class="syllable-buttons"></div>
                </section>
            </article>
            <article class="card phonetic-detail syllable-detail-host"></article>
        </section>`;
}

function isCurrent(page, host, request) {
    return activePage === page && page.isConnected && host.request === request;
}

function componentButton(details, key) {
    const value = details[key];
    const label = key === "initial" ? "Initial" : "Final";
    const text = `${label} · ${value ?? "Unclassified"}`;
    return details[`${key}Data`]
        ? `<button class="button button-outline" data-go="${key}s" data-component="${value}">${text}</button>`
        : `<span>${value === "" ? "Initial · None" : text}</span>`;
}

async function renderDetails(page) {
    const detail = getSyllableDetails(selectedSyllable);
    page.querySelector("[data-syllable-details]").textContent = `View ${detail.pinyin} details`;
    const host = page.querySelector(".syllable-detail-host");
    const request = Symbol();
    host.request = request;
    host.innerHTML = `
        <h3 class="phonetic-detail-symbol" tabindex="-1">${detail.pinyin}</h3>
        <div class="phonetic-properties">
            ${componentButton(detail, "initial")} ${componentButton(detail, "final")}
            <span>${detail.extended ? "Extended inventory" : "Main inventory"}</span>
            ${detail.uncommon ? "<span>Uncommon</span>" : ""}
        </div>
        ${detail.realization ? '<p class="muted">This syllable has a context-dependent final realization.</p>' : ""}
        <h4>Tones</h4>
        <p class="muted">Attestation reflects dictionary readings. Surface tones can change in speech.</p>
        <div class="syllable-tones" aria-live="polite">Loading tone attestation…</div>
        <div class="syllable-examples"></div>`;
    const tones = host.querySelector(".syllable-tones");
    try {
        const result = await getSyllableToneAttestation(detail.pinyin);
        if (!isCurrent(page, host, request)) return;
        tones.innerHTML = result.forms.map(form => `
            <button class="button button-outline" data-syllable-tone="${form.numbered}"
                aria-pressed="false">
                <strong>${escapeHTML(form.marked)}</strong>
                <span>${escapeHTML(form.toneName)} · ${form.attested ? "Attested" : "Unattested"}</span>
            </button>`).join("");
        if (selectedTone !== null) {
            showTone(page, tones.querySelectorAll("[data-syllable-tone]")[selectedTone - 1]);
        }
    } catch {
        if (isCurrent(page, host, request)) {
            tones.innerHTML = '<p>Could not load tone attestation.</p><button class="button button-outline" data-syllable-retry>Tone data retry</button>';
        }
    }
}

function renderExample(example, index) {
    const hanzi = example.syllables.map(part => {
        const character = escapeHTML(part.hanzi);
        return part.target ? `<mark>${character}</mark>` : character;
    }).join("");
    const pinyin = example.syllables.map(part => {
        const reading = escapeHTML(part.marked);
        return part.target ? `<mark>${reading}</mark>` : reading;
    }).join(" ");
    return `<li>
        <span class="syllable-hanzi" lang="zh-Hans">${hanzi}</span>
        <span>${pinyin}</span>
        <span class="muted">${example.definitions.map(escapeHTML).join(" · ")}</span>
        ${example.syllables.some(part => part.erhua)
            ? '<span class="muted">r marks rhotic suffix 儿.</span>' : ""}
        ${example.syllables.some(part => part.unparsed)
            ? '<span class="muted">Some tokens use source notation.</span>' : ""}
        ${example.audio.eligible
            ? `<button class="button button-outline" data-syllable-audio="${index}">Play provisional TTS</button>` : ""}
    </li>`;
}

async function showTone(page, button) {
    const parsed = parsePinyin(button.dataset.syllableTone);
    selectedTone = parsed.tone;
    stopSpeaking();
    page.querySelectorAll("[data-syllable-tone]").forEach(item =>
        item.setAttribute("aria-pressed", String(item === button))
    );
    const host = page.querySelector(".syllable-examples");
    const request = Symbol();
    host.request = request;
    host.examples = [];
    host.innerHTML = '<p role="status">Loading examples…</p>';
    try {
        const record = await getPronunciationExamples(parsed.numbered);
        if (!isCurrent(page, host, request)) return;
        const contextualFirst = record.preferredExampleType === "contextual";
        const groups = [["Characters", record.characters], ["In words", record.contextual]];
        if (contextualFirst) groups.reverse();
        host.examples = groups.flatMap(([, examples]) => examples);
        let index = 0;
        host.innerHTML = host.examples.length
            ? `<h4>Examples for ${escapeHTML(record.marked)}</h4>
                <p class="muted">Browser speech is provisional. The voice may read a different tone.</p>
                <p role="status" class="syllable-audio-status"></p>
                ${groups.filter(([, examples]) => examples.length).map(([label, examples]) =>
                    `<h5>${label}</h5><ul class="syllable-example-list">${examples.map(example =>
                        renderExample(example, index++)
                    ).join("")}</ul>`
                ).join("")}`
            : `<p role="status">${record.attested ? "No examples selected for this reading." : "This tone is unattested in the dataset."}</p>`;
    } catch (error) {
        if (isCurrent(page, host, request)) {
            const message = document.createElement("p");
            message.setAttribute("role", "status");
            message.textContent = error.code === "examples-not-included"
                ? "This build excludes the optional pronunciation examples."
                : "Could not load examples. Select the tone again to retry.";
            host.replaceChildren(message);
        }
    }
}

async function playExample(page, button) {
    const host = page.querySelector(".syllable-examples");
    const example = host.examples[Number(button.dataset.syllableAudio)];
    if (!example?.audio.eligible) return;
    const request = Symbol();
    host.playback = request;
    const status = host.querySelector(".syllable-audio-status");
    status.textContent = "Playing…";
    try {
        await speakMandarin(example.audio.text);
        if (activePage === page && status.isConnected && host.playback === request) {
            status.textContent = "";
        }
    } catch (error) {
        if (activePage === page && status.isConnected && host.playback === request) {
            status.textContent = `Playback unavailable. ${error.message}`;
        }
    }
}

function selectSyllable(page, pinyin, tone = null) {
    stopSpeaking();
    selectedSyllable = pinyin;
    selectedTone = tone;
    page.querySelectorAll("[data-syllable]").forEach(button => {
        const selected = button.dataset.syllable === pinyin;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
    renderDetails(page);
}

export function mountSyllables(container) {
    const page = container.querySelector(".syllables-page");
    activePage = page;
    renderBrowse(page, matchingSyllables(parsePinyin(filters.search)));
    renderDetails(page);

    const search = page.querySelector('[data-syllable-filter="search"]');
    function updateBrowse() {
        const parsed = parsePinyin(filters.search);
        const matches = matchingSyllables(parsed);
        renderBrowse(page, matches);
        if (parsed && matches.length === 1) {
            selectSyllable(page, parsed.base, parsed.tone);
        }
    }

    page.addEventListener("input", event => {
        const key = event.target.dataset.syllableFilter;
        if (!key || event.isComposing) return;
        filters[key] = event.target.value;
        updateBrowse();
    });
    search.addEventListener("compositionend", () => {
        filters.search = search.value;
        updateBrowse();
    });
    page.addEventListener("click", event => {
        const button = event.target.closest("button");
        if (!button) return;
        if (button.hasAttribute("data-syllable")) {
            const parsed = parsePinyin(filters.search);
            selectSyllable(page, button.dataset.syllable, parsed?.tone ?? null);
        } else if (button.hasAttribute("data-syllable-tone")) {
            showTone(page, button);
        } else if (button.hasAttribute("data-syllable-audio")) {
            playExample(page, button);
        } else if (button.hasAttribute("data-syllable-details")) {
            page.querySelector(".syllable-detail-host h3").focus();
        } else if (button.hasAttribute("data-syllable-reset")) {
            for (const control of page.querySelectorAll("[data-syllable-filter]")) {
                const key = control.dataset.syllableFilter;
                control.value = filters[key] = key === "search" ? "" : any;
            }
            updateBrowse();
            search.focus();
        } else if (button.hasAttribute("data-syllable-retry")) {
            renderDetails(page);
            page.querySelector(".syllable-detail-host h3").focus({ preventScroll: true });
        }
    });
}

export function unmountSyllables() {
    activePage = null;
}
