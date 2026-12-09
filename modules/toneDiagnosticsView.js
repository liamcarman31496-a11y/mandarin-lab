import { escapeHTML } from "./lessonStages.js";
import { TONE_STAGES } from "./toneTraining.js";

const fraction = item => `${item.correct}/${item.count}`;
const toneNumbers = [1, 2, 3, 4];

function matrix(rows, position) {
    return `<table class="tone-confusion">
        <caption>${position} syllable · expected rows, chosen columns</caption>
        <thead><tr><th scope="col">Tone</th>${toneNumbers.map(tone => `<th scope="col">${tone}</th>`).join("")}
           <th scope="col">Total</th></tr></thead>
        <tbody>${rows.map((row, index) => `<tr><th scope="row">${index + 1}</th>${
            row.map((count, chosen) => `<td class="${chosen === index ? "tone-confusion-correct" : ""}">${count}</td>`).join("")
        }<td>${row.reduce((sum, count) => sum + count, 0)}</td></tr>`).join("")}</tbody>
    </table>`;
}

function entries(groups) {
    return `<dl class="tone-diagnostic-counts">${groups.map(([label, count]) =>
        `<div><dt>${escapeHTML(label)}</dt><dd>${typeof count === "string" ? count : fraction(count)}</dd></div>`
    ).join("")}</dl>`;
}

function profileLabel(profile) {
    if (!profile) return "Voice or settings unrecorded";
    if (profile === "mixed") return "Mixed playback configurations";
    const [name, language, , rate, pitch] = JSON.parse(profile);
    return `${name} (${language}) · rate ${rate}, pitch ${pitch}`;
}

export function renderToneDiagnostics(data) {
    if (!data.observations.length) return '<p class="muted">No compatible tone answers yet.</p>';
    const firstCount = data.assistance.independent.count + data.assistance.assisted.count;
    const contextRows = [...data.neighbors].sort((a, b) => a.position - b.position ||
        a.tone - b.tone || a.neighbor - b.neighbor);
    return `
        <p class="muted">Counts show correct answers / observed answers. Matrices count first answers only. Supplied and untested syllables are excluded.</p>
        ${entries([
            ["Isolated tone", data.isolated], ["First syllable", data.first], ["Second syllable", data.second],
            ["Complete word pair", data.pairs], ["Without hints or supplied tones", data.assistance.independent],
            ["With hints or supplied tones", data.assistance.assisted], ["Corrections after feedback", data.corrections]
        ])}
        <div class="tone-diagnostic-matrices">${matrix(data.matrices[0], "First")}${matrix(data.matrices[1], "Second")}</div>
        <details><summary>Playback and hints</summary>
            <p class="muted">Groups describe listening behavior before first answers. Playback speed can change synthesized prosody, and learners choose when to replay.</p>
            ${entries([
                ["Normal only", data.speed.normal], ["Slow only", data.speed.slow], ["Both speeds", data.speed.both],
                ["Speed unknown", data.speed.unknown], ["No replay", data.replay.none],
                ["One or more replays", data.replay.withReplay], ["Replay history unknown", data.replay.unknown],
                ["Completed replays before first answers", String(data.replay.total)], ["Hints requested", `${data.hints}/${firstCount}`]
            ])}
            <h4>Voice and settings</h4>
            <p class="muted">Overall counts include every playback profile. Recommendations use comparable recent playback where available.</p>
            ${entries([...data.profiles].map(([profile, value]) => [profileLabel(profile), value]))}</details>
        <details><summary>Tones and neighboring contexts</summary>
            <p class="muted">Context rates use the lexical tone on the other syllable of each word. Phrase-level listening needs a separate stimulus set.</p>
            ${entries(data.toneAccuracy.map((value, index) => [`Tone ${index + 1} in words`, value]))}
            ${entries(contextRows.map(row => [`Syllable ${row.position + 1} · tone ${row.tone} next to ${row.neighbor}`, row]))}
        </details>
        <details><summary>Recent sessions</summary>
            ${entries(data.sessions.slice(-12).reverse().map(session => {
                const date = new Date(session.date);
                const day = Number.isNaN(date.getTime()) ? "" : ` · ${date.toLocaleDateString()}`;
                const label = TONE_STAGES[session.stage]?.label ??
                    (session.stage === "mixed" ? "Mixed tone practice" : "Earlier tone-pair practice");
                return [label + day, session];
            }))}</details>`;
}
