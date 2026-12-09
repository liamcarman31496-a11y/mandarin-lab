import { getAttempts, LEARNING_DOMAINS } from "./evidence.js";
import { LISTENING_CATEGORIES } from "./listeningData.js";
import { createListeningSession, listeningStats, LISTENING_TYPE } from "./listeningEngine.js";
import { createListeningPlayer } from "./listeningAudio.js";

import { TONE_STAGES } from "./toneTraining.js";
import { recommendToneTraining, toneDiagnostics } from "./toneDiagnostics.js";
import { renderToneDiagnostics } from "./toneDiagnosticsView.js";
import { pairPattern } from "./toneReferenceData.js";
import { renderPitchContour } from "./toneReferenceView.js";

import { getPhoneticsActivities, getPhoneticsLesson } from "./curriculumPlan.js";

const labels = { ...LISTENING_CATEGORIES, mixed: "Mixed practice",
    ...Object.fromEntries(Object.entries(TONE_STAGES).map(([key, stage]) => [key, stage.label])) };
const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const escapeHTML = value => String(value).replace(/[&<>"']/g, character => entities[character]);

export function renderListening(options = {}) {
    const origin = getPhoneticsLesson(options.origin);
    return `<section class="page listening-page">
        <header class="page-heading"><span class="eyebrow">听辨 · Listening Lab</span>
            <h2>Listening Lab</h2>
            <div class="phonetics-actions"><button class="button button-outline" data-go="phonetics">All sounds</button>
            <button class="button button-outline" data-go="tones">Tone explorer</button>
            ${origin ? `<button class="button button-outline" data-go="curriculum" data-lesson="${origin.id}">Back to lesson</button>` : ""}</div>
        </header>
        <p class="muted">Practice with provisional browser speech. Scores depend on the voice used. Scored playback uses fixed normal and slow rates and default pitch. Slower speech can change phrasing.</p>
        <div class="card" data-listening-host></div>
        <section class="card" data-tone-recommendation hidden></section>
        <details class="card" data-tone-diagnostics>
            <summary>Tone diagnostics</summary>
            <div data-tone-results></div>
        </details>
        <details class="card" data-listening-history>
            <summary>Saved practice by contrast</summary>
            <p class="muted">First answers, replays, hints, and corrections are tracked separately.</p>
            <div data-history-results></div>
        </details>
    </section>`;
}

function statistics(attempts) {
    const { totals, contrasts } = listeningStats(attempts);
    if (!totals.first) return '<p class="muted">No scored answers yet.</p>';
    return `<p><strong>${totals.correct}/${totals.first}</strong> correct on the first answer.
        ${totals.unassistedCorrect} correct without hints, ${totals.assisted} with assistance.</p>
        <p class="muted">${totals.replays} replays before scored answers · ${totals.corrected}/${totals.corrections} successful corrections</p>
        <div class="listening-breakdown">${contrasts.map(([contrast, group]) => `
            <div><strong>${escapeHTML(contrast)}</strong>
                <span>${group.correct}/${group.first} first answers correct</span>
                <span class="muted">${group.unassistedCorrect} correct without hints · ${group.assisted} assisted ·
                    ${group.replays} replays before scored answers · ${group.corrected}/${group.corrections} corrected</span></div>`).join("")}</div>`;
}

function toneScaffold(stimulus) {
    const task = stimulus.toneTask;
    if (!task || task.context !== "word" || task.positions.length === 2) return "";
    return `<div class="tone-listening-slots" aria-label="Syllables in order">${task.expected.map((_, position) => {
        const label = position === 0 ? "First" : "Second";
        const test = task.positions.includes(position);
        const supplied = task.supplied?.position === position;
        return `<span class="${test ? "tone-listening-target" : ""}"><strong>${label}</strong>
            ${test ? "Your answer" : supplied ? `Tone ${task.supplied.tone} given` : "Listen for context"}</span>`;
    }).join("")}</div>`;
}

function feedback(stimulus, latest) {
    const lexical = stimulus.toneTask?.expected ?? (
        ["tone", "pair"].includes(stimulus.category) ? [...stimulus.answer].map(Number) : null
    );
    const schematic = lexical?.length === 2 ? pairPattern(...lexical) : lexical;
    const rhythm = lexical?.length === 2 && lexical[0] === 3
        ? "A low first syllable can be missed when you expect a full dip and rise. Listen again for its low pitch before the next tone." : "";
    return `<div class="listening-feedback">
        <strong role="status">${latest.correct ? latest.attemptNumber === 2 ? "Correction correct" : "Correct" : "Incorrect"}</strong>
        <p>Your answer · ${stimulus.options[latest.answer]}<br>Correct answer · ${stimulus.options[stimulus.answer]}</p>
        <p><span lang="zh-Hans">${stimulus.hanzi}</span> · ${stimulus.pinyin} · ${stimulus.meaning}</p>
        ${lexical?.length === 2 ? `<p>Word’s lexical tones · ${lexical.join(" → ")}</p>` : ""}
        <p>${stimulus.explanation} ${rhythm}</p>
        ${schematic ? `<figure>${renderPitchContour(schematic)}
            <figcaption class="muted">Schematic relative pitch. This curve illustrates a possible realization.</figcaption></figure>` : ""}
    </div>`;
}

export function mountListening(container, options = {}) {
    const page = container.querySelector(".listening-page");
    const host = page.querySelector("[data-listening-host]");
    const history = page.querySelector("[data-listening-history]");
    const historyResults = page.querySelector("[data-history-results]");
    const player = createListeningPlayer();
    const toneResults = page.querySelector("[data-tone-results]");
    const recommendationHost = page.querySelector("[data-tone-recommendation]");
    let recommendation;
    let active = true;
    const origin = getPhoneticsLesson(options.origin);
    const stage = origin && getPhoneticsActivities(origin).practice;
    const curriculum = stage && [stage.activity.category, stage.activity.followUp].includes(options.mode)
        ? { lessonId: origin.id, stageId: stage.id, activityId: stage.activity.id } : undefined;
    let session = null;
    let historyRequest = 0;
    let category = Object.hasOwn(labels, options.mode) ? options.mode : "mixed";
    if (options.mode === category) session = createListeningSession(category, { target: options.target, curriculum });
    let isPlaying = false;
    let playbackRequest = 0;
    let audioMessage = "";
    let selected = "";

    async function refreshHistory() {
        const request = ++historyRequest;
        historyResults.textContent = "Loading saved practice…";
        try {
            const attempts = await getAttempts({ domain: LEARNING_DOMAINS.PHONETICS });
            if (!active || request !== historyRequest) return;
            const listening = attempts.filter(attempt => attempt.exerciseType === LISTENING_TYPE);
            historyResults.innerHTML = statistics(listening);
            const data = toneDiagnostics(listening);
            toneResults.innerHTML = renderToneDiagnostics(data);
            recommendation = recommendToneTraining(data.observations);
            recommendationHost.innerHTML = `<h3>Recommended next</h3>
                <p>${TONE_STAGES[recommendation.stage].label}</p>
                <p class="muted">${recommendation.reason} Recommendations use provisional practice thresholds.</p>
                <button class="button button-outline" data-listen="recommended">Start recommended practice</button>`;
            recommendationHost.hidden = Boolean(session);
        } catch {
            if (!active || request !== historyRequest) return;
            historyResults.innerHTML = '<p>Saved practice could not be loaded.</p><button class="button button-outline" data-listen="history">Retry</button>';
            toneResults.innerHTML = historyResults.innerHTML;
        }
    }

    function render(focus) {
        recommendationHost.hidden = Boolean(session) || !recommendation;
        if (!session) {
            host.innerHTML = `<h3 tabindex="-1">Start a session</h3>
                <div class="listening-start">
                    <label>Exercise type <select data-listen-category>${[
                        ["Tone progression", Object.keys(TONE_STAGES)],
                        ["Original practice modes", ["tone", "pair", "aspiration", "place", "nasal", "mixed"]]
                    ].map(([label, keys]) => `<optgroup label="${label}">${keys.map(key =>
                        `<option value="${key}" ${key === category ? "selected" : ""}>${labels[key]}</option>`
                    ).join("")}</optgroup>`).join("")}</select></label>
                    <button class="button button-primary" data-listen="start">Start practice</button>
                    <button class="button button-outline" data-listen="benchmark">Start independent benchmark</button>
                </div>
                <p class="muted" data-stage-detail>${TONE_STAGES[category]?.detail ?? ""}</p>`;
        } else if (!session.current) {
            host.innerHTML = `<h3 tabindex="-1">Session complete</h3>
                <p>${session.exercises.length - session.skipped.size} answered · ${session.skipped.size} skipped</p>
                ${statistics(session.attempts)}
                <details><summary>Tone diagnostics for this session</summary>${renderToneDiagnostics(toneDiagnostics(session.attempts))}</details>
                <button class="button button-primary" data-listen="restart">New session</button>`;
        } else {
            const { stimulus, options } = session.current;
            const latest = session.latest;
            const finished = latest?.correct || latest?.attemptNumber === 2;
            const blocked = session.saving || Boolean(session.saveError);
            host.innerHTML = `
                <p class="muted">${labels[stimulus.category]} · ${session.index + 1} of ${session.exercises.length}</p>
                <progress aria-label="Questions completed" value="${session.index}" max="${session.exercises.length}"></progress>
                <h3 tabindex="-1">${stimulus.question}</h3>
                ${toneScaffold(stimulus)}
                <div class="phonetics-actions">
                    <button class="button button-outline" data-listen="play" ${blocked ? "disabled" : ""}>${isPlaying ? "Stop audio" : session.played ? "Replay" : "Play audio"}</button>
                    <button class="button button-outline" data-listen="slow" ${isPlaying || blocked ? "disabled" : ""}>Play slower</button>
                    ${latest || stimulus.category === "tone-benchmark" ? "" : `<button class="button button-outline" data-listen="hint" ${session.assisted || isPlaying ? "disabled" : ""}>Show hint</button>`}
                </div>
                <p class="muted" role="status" data-listen-audio-status>${escapeHTML(audioMessage)}</p>
                ${!latest && session.assisted ? `<p>${stimulus.hint}</p>` : ""}
                ${latest ? feedback(stimulus, latest) : ""}
                ${session.saveError ? '<p role="alert">This answer is in the session but could not be saved.</p><button class="button button-outline" data-listen="retry">Retry saving</button>' : ""}
                ${session.saving ? '<p role="status">Saving answer…</p>' : ""}
                ${finished ? "" : `<form data-listening-answer>
                    <fieldset ${!session.played || isPlaying || session.saving || session.saveError ? "disabled" : ""}>
                        <legend>${latest ? "Choose a correction" : "Choose an answer"}</legend>
                        <div class="listening-options ${options.length > 8 ? "listening-options-pairs" : ""}">${options.map(key => `
                            <label><input type="radio" name="answer" value="${key}" ${selected === key ? "checked" : ""}>
                                <span>${stimulus.options[key]}</span></label>`).join("")}</div>
                        <button class="button button-primary" type="submit" ${!selected ? "disabled" : ""}>
                            ${latest ? "Submit correction" : "Submit answer"}</button>
                    </fieldset>
                </form>`}
                <button class="button button-outline" data-listen="next" ${session.saving || session.saveError ? "disabled" : ""}>
                    ${latest ? session.index + 1 === session.exercises.length ? "See summary" : "Next exercise" : "Skip exercise"}</button>`;
        }
        if (focus) host.querySelector(focus)?.focus({ preventScroll: focus !== "h3" });
    }

    render();
    refreshHistory();

    page.addEventListener("change", event => {
        if (event.target.matches("[data-listen-category]")) {
            category = event.target.value;
            host.querySelector("[data-stage-detail]").textContent = TONE_STAGES[category]?.detail ?? "";
        }
        if (!event.target.matches('[name="answer"]')) return;
        selected = event.target.value;
        event.target.form.querySelector('[type="submit"]').disabled = false;
    });

    page.addEventListener("submit", async event => {
        if (!event.target.matches("[data-listening-answer]")) return;
        event.preventDefault();
        if (!active || isPlaying) return;
        const answer = selected;
        const promise = session.submit(answer);
        selected = "";
        render("h3");
        const accepted = await promise;
        if (!active || !accepted) return;
        render(session.saveError ? '[data-listen="retry"]' : '[data-listen="next"]');
        refreshHistory();
    });

    history.addEventListener("toggle", () => {
        if (history.open && active) refreshHistory();
    });

    page.addEventListener("click", async event => {
        const button = event.target.closest("[data-listen]");
        if (!active || !button) return;
        const action = button.dataset.listen;
        if (["start", "recommended", "benchmark"].includes(action)) {
            if (session) return;
            if (action === "recommended") category = recommendation.stage;
            if (action === "benchmark") category = "tone-benchmark";
            session = createListeningSession(category, { target: action === "recommended" ? recommendation.target : undefined });
            render("h3");
        } else if (action === "restart") {
            session = null;
            render("[data-listen-category]");
        } else if (action === "hint") {
            session.hint();
            render(session.played ? '[name="answer"]' : '[data-listen="play"]');
        } else if (action === "play" || action === "slow") {
            if (session.saving || session.saveError) return;
            if (isPlaying) {
                playbackRequest++;
                player.stop();
                isPlaying = false;
                audioMessage = "";
                render('[data-listen="play"]');
                return;
            }
            const request = ++playbackRequest;
            isPlaying = true;
            audioMessage = "Playing…";
            const exercise = session.current;
            const speed = action === "slow" ? "slow" : "normal";
            render('[data-listen="play"]');
            try {
                let configuration;
                const completed = await player.play(exercise.source, speed, actual => { configuration = actual; });
                if (!active || session?.current !== exercise || request !== playbackRequest) return;
                if (completed) session.heard(speed, configuration);
                audioMessage = completed ? "" : "Playback interrupted. Tap Play to try again.";
            } catch (error) {
                if (!active || session?.current !== exercise || request !== playbackRequest) return;
                audioMessage = error.message;
            }
            isPlaying = false;
            const focus = host.contains(document.activeElement) ? '[data-listen="play"]' : null;
            render(focus);
        } else if (action === "next") {
            if (!session.next({ skip: true })) return;
            playbackRequest++;
            player.stop();
            isPlaying = false;
            selected = "";
            audioMessage = "";
            render("h3");
        } else if (action === "retry") {
            if (session.saving) return;
            const promise = session.retrySave();
            render("h3");
            await promise;
            if (active) {
                render(session.saveError ? '[data-listen="retry"]' : '[data-listen="next"]');
                refreshHistory();
            }
        } else if (action === "history") {
            refreshHistory();
        }
    });

    return () => {
        active = false;
        player.stop();
    };
}
