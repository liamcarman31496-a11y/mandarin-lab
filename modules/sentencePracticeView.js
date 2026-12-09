import { getAllRecords } from "./database.js";
import { getAttempts } from "./evidence.js";
import { speakMandarin, stopSpeaking } from "./audio.js";
import { escapeHTML } from "./lessonStages.js";
import { buildSentencePractice, createSentenceSession, PRACTICE_MODES, SENTENCE_PRACTICE_TYPE } from "./sentencePractice.js";

export function renderSentencePractice() {
    return `<section class="page sentence-practice">
        <header class="page-heading"><span class="eyebrow">造句 · Practice</span>
            <h2>Build Mandarin sentences</h2>
            <p>Use familiar words in new combinations, or try a challenge with new material.</p>
            <button class="button button-outline" data-go="lessons">Lessons</button>
        </header>
        <article class="card" data-sentence-host><p role="status">Loading practice…</p></article>
    </section>`;
}

function renderFeedback(record, card) {
    const sentence = card.sentence;
    const status = record.correct ? record.attemptNumber === 2 ? "Correction correct" : "Correct"
        : "That answer gives a different result in this exercise.";
    return `<div class="listening-feedback"><strong role="status">${status}</strong>
        <p>Your answer · ${escapeHTML(record.submittedAnswer)}</p>
        <p><strong lang="zh-Hans">${escapeHTML(sentence.hanzi)}</strong> · ${escapeHTML(sentence.pinyin)}<br>
            ${escapeHTML(sentence.translation)}</p>
        <p class="muted">${escapeHTML(sentence.pattern)}</p>
        <button class="button button-outline" data-sentence-action="audio">Play Mandarin</button>
    </div>`;
}

function slate(card, hint, words) {
    const sentence = card.sentence;
    if (!hint) return "";
    const phrase = card.mode === "missing" ? "Focus on the missing word and the gloss." : sentence.pattern;
    const vocabulary = sentence.vocabularyIds.map(id => words.get(id)).filter(Boolean);
    return `<aside class="sentence-scaffold">
        <p>${escapeHTML(phrase)}</p>
        ${hint >= 2 ? `<p>Vocabulary cue · ${escapeHTML(vocabulary.find(word => word.hanzi !== card.blankWord)?.hanzi ?? "")}</p>` : ""}
        ${hint >= 3 ? `<p>Word bank · ${[...sentence.tokens].sort().map(escapeHTML).join(" · ")}</p>` : ""}
        ${hint === 4 ? `<p>Worked answer · <strong>${escapeHTML(card.answer)}</strong></p>
            <p class="muted">${escapeHTML(sentence.pinyin)}</p>` : ""}
    </aside>`;
}

export function mountSentencePractice(container, options = {}) {
    const page = container.querySelector(".sentence-practice");
    const host = page.querySelector("[data-sentence-host]");
    let active = true;
    let data;
    let words;
    let grammar;
    let session;
    let mode = "mix";
    let challenge = false;
    let raw = "";
    let placed = [];
    let message = "";
    let composing = false;
    let audioRequest = 0;

    function updateText(text) {
        raw = text;
        const submit = host.querySelector("[data-sentence-form] button[type=submit]");
        if (submit) submit.disabled = composing || !raw.trim() || session.saving || session.error;
    }

    function render(focus) {
        if (!session) {
            const available = buildSentencePractice(data, { size: 1 }).available;
            host.innerHTML = `<h3 tabindex="-1">Start practice</h3>
                <div class="listening-start"><label>Exercise type
                    <select data-sentence-mode>${Object.entries(PRACTICE_MODES).map(([id, label]) =>
                        `<option value="${id}" ${mode === id ? "selected" : ""}>${label}</option>`).join("")}</select></label>
                    <label class="sentence-check"><input type="checkbox" data-sentence-challenge ${challenge ? "checked" : ""}> Challenge with unfamiliar material</label>
                    <button class="button button-primary" data-sentence-action="start">Start</button>
                </div>
                ${available ? '<button class="button button-outline" data-sentence-action="delayed">Try delayed retrieval</button>'
                    : '<p class="muted">Complete a vocabulary and grammar stage to unlock familiar combinations. Challenge practice is available now.</p>'}
                <p role="status">${escapeHTML(message)}</p>`;
        } else if (!session.card) {
            const first = session.results.filter(record => record.attemptNumber === 1);
            const independent = first.filter(record => record.assistance === "none");
            const corrections = session.results.filter(record => record.attemptNumber === 2);
            host.innerHTML = `<h3 tabindex="-1">Practice complete</h3>
                <p>${first.filter(row => row.correct).length}/${first.length} correct first answers.
                    ${independent.filter(row => row.correct).length}/${independent.length} correct independent first answers.
                    ${corrections.filter(row => row.correct).length}/${corrections.length} corrections.</p>
                <button class="button button-primary" data-sentence-action="restart">New practice</button>`;
        } else {
            const card = session.card;
            const sentence = card.sentence;
            const latest = session.latest;
            const finished = latest?.correct || latest?.attemptNumber === 2;
            const unfamiliar = [...sentence.unfamiliarVocabularyIds.map(id => words.get(id)?.hanzi),
                ...sentence.unfamiliarGrammarIds.map(id => grammar.get(id)?.title)].filter(Boolean);
            const blocked = session.saving || session.error;
            host.innerHTML = `
                <p class="muted">${PRACTICE_MODES[card.mode]} · ${session.index + 1} of ${session.size}
                 ${card.prior ? " · Delayed retrieval" : unfamiliar.length ? " · Challenge" : ""}</p>
                <progress aria-label="Practice progress" max="${session.size}" value="${session.index}"></progress>
                <h3 tabindex="-1">${card.mode === "negative" ? "Make this statement negative" :
                    card.mode === "question" ? "Ask it as a yes/no question" :
                    card.mode === "missing" ? "Recall the word that fits" :
                    card.mode === "order" ? "Build the sentence with the tiles" :
                    card.mode === "comprehend" ? "Choose the meaning" : "Express this in Mandarin"}</h3>
                <p class="sentence-prompt" ${["negative", "question", "missing", "comprehend"].includes(card.mode) ? 'lang="zh-Hans"' : ""}>${escapeHTML(card.prompt)}</p>
                ${card.mode === "missing" ? `<p class="muted">${escapeHTML(sentence.translation)}</p>` : ""}
                ${unfamiliar.length ? `<p class="muted">New in this exercise · ${unfamiliar.map(escapeHTML).join(" · ")}</p>` : ""}
                ${latest && !session.error ? renderFeedback(latest, card) : ""}
                ${session.error ? '<p role="alert">The answer could not be saved.</p><button class="button button-outline" data-sentence-action="retry">Retry saving</button>' : ""}
                <p class="muted" data-sentence-message role="status">${session.saving ? "Saving…" : escapeHTML(message)}</p>
                ${!finished && !session.error ? `
                    <form data-sentence-form>
                    <fieldset ${blocked ? "disabled" : ""}>
                    ${card.mode === "comprehend" ? `<legend>Select an English meaning</legend>
                        <div class="listening-options">${card.choices.map(choice =>
                        `<label><input type="radio" name="meaning" value="${escapeHTML(choice)}" ${choice === raw ? "checked" : ""}>${escapeHTML(choice)}</label>`).join("")}</div>`
                        : card.mode === "order" ? `<legend>Tap tiles in sentence order</legend>
                        <p lang="zh-Hans" class="sentence-tile-line">${escapeHTML(raw || "＿")}</p>
                        <div class="phonetics-actions">${card.tokens.map(token => `<button class="button button-outline"
                            type="button" lang="zh-Hans" data-sentence-action="tile" data-index="${token.index}" ${placed.includes(token.index) ? "disabled" : ""}>${escapeHTML(token.text)}</button>`).join("")}
                            <button class="button button-outline" type="button" data-sentence-action="undo" ${placed.length ? "" : "disabled"}>Undo</button></div>`
                        : `<label for="sentence-response">Your Mandarin answer</label>
                            <textarea id="sentence-response" class="production-input" lang="zh-Hans" rows="2"
                                autocomplete="off" autocapitalize="off" spellcheck="false">${escapeHTML(raw)}</textarea>`}
                    <button class="button button-primary" type="submit" ${raw.trim() ? "" : "disabled"}>
                        ${latest ? "Submit correction" : "Check answer"}</button>
                    </fieldset>
                    </form>
                    <button class="button button-outline" data-sentence-action="hint" ${blocked || session.hint >= 4 ? "disabled" : ""}>
                        ${["Show structure", "Show vocabulary cue", "Show word bank", "Show worked answer", "Worked answer shown"][session.hint]}</button>
                    ${slate(card, session.hint, words)}` : ""}
                <button class="button button-outline" data-sentence-action="next" ${blocked ? "disabled" : ""}>
                    ${latest ? session.index + 1 === session.size ? "See summary" : "Next exercise" : "Skip"}</button>`;
        }
        host.querySelector(focus || '[data-sentence-message]')?.focus({ preventScroll: focus !== "h3" });
    }

    function updateResult(outcome) {
        message = outcome === "unsupported" ? "This answer is outside the supported patterns. Try another phrasing or reveal the worked answer."
            : outcome === "empty" ? "Enter an answer first." : "";
        if (outcome === "unsupported" || outcome === "empty") {
            host.querySelector("[data-sentence-message]").textContent = message;
            host.querySelector("#sentence-response")?.focus();
            return;
        }
        if (session.latest && !session.error) {
            if (!data.attempts.some(record => record.id === session.latest.id)) {
                data.attempts.push({ ...session.latest, recordedAt: new Date().toISOString() });
            }
            raw = "";
            placed = [];
        }
        render(session.error ? "[data-sentence-action=retry]" : "[data-sentence-action=next]");
    }

    function start(delayed = false) {
        const practice = buildSentencePractice(data, { mode, challenge: delayed ? false : challenge, delayed });
        if (!practice.cards.length) {
            message = "No suitable items for that mode yet. Try mixed practice, a lesson, or a challenge.";
            render("[data-sentence-mode]");
            return;
        }
        if (delayed && !practice.cards[0].prior) {
            message = "No delayed items are due for this mode yet.";
            render("[data-sentence-mode]");
            return;
        }
        session = createSentenceSession(practice);
        message = "";
        render("h3");
    }

    async function load() {
        try {
            const [vocabulary, grammarRows, lessons, progress, authored, attempts] = await Promise.all([
                getAllRecords("vocabulary"), getAllRecords("grammar"), getAllRecords("lessons"),
                getAllRecords("progress"), getAllRecords("sentences"), getAttempts()
            ]);
            if (!active) return;
            words = new Map(vocabulary.map(word => [word.id, word]));
            grammar = new Map(grammarRows.map(row => [row.id, row]));
            data = { words: vocabulary, lessons, progress, authored, attempts };
            if (options.review === "true") start(true);
            else render();
        } catch {
            if (active) host.innerHTML = '<p role="alert">Practice could not be loaded.</p><button class="button button-outline" data-sentence-action="load">Retry</button>';
        }
    }

    page.addEventListener("compositionstart", event => {
        if (!event.target.matches("#sentence-response")) return;
        composing = true;
        updateText(event.target.value);
    });
    page.addEventListener("compositionend", event => {
        if (!event.target.matches("#sentence-response")) return;
        composing = false;
        updateText(event.target.value);
    });
    page.addEventListener("input", event => {
        if (event.target.matches("#sentence-response")) updateText(event.target.value);
    });
    page.addEventListener("change", event => {
        const control = event.target;
        if (control.matches("[data-sentence-mode]")) mode = control.value;
        else if (control.matches("[data-sentence-challenge]")) challenge = control.checked;
        else if (control.matches('[name="meaning"]')) updateText(control.value);
    });
    page.addEventListener("submit", async event => {
        if (!event.target.matches("[data-sentence-form]")) return;
        event.preventDefault();
        if (!active || composing || session.saving || session.error) return;
        const pending = session.submit(raw);
        if (session.saving) render();
        const outcome = await pending;
        if (active && outcome) updateResult(outcome);
    });
    page.addEventListener("click", async event => {
        const button = event.target.closest("[data-sentence-action]");
        if (!button || !active || composing || session?.saving) return;
        const { sentenceAction: action, index } = button.dataset;
        if (action === "start" || action === "delayed") start(action === "delayed");
        else if (action === "load") {
            button.disabled = true;
            load();
        } else if (action === "restart") {
            session = null;
            message = "";
            render("h3");
        } else if (action === "retry") {
            const pending = session.retry();
            render();
            const saved = await pending;
            if (active) updateResult(saved ? "saved" : "failed");
        } else if (action === "next") {
            if (!session.next()) return;
            stopSpeaking();
            audioRequest++;
            raw = "";
            placed = [];
            message = "";
            composing = false;
            render("h3");
        } else if (action === "hint") {
            session.showHint();
            render(host.querySelector("#sentence-response") ? "#sentence-response" : "[data-sentence-action=hint]");
        } else if (action === "tile" || action === "undo") {
            if (action === "tile") placed.push(Number(index));
            else placed.pop();
            raw = placed.map(i => session.card.sentence.tokens[i]).join("");
            render('[data-sentence-action="tile"]:not([disabled]), [data-sentence-form] button[type=submit]');
        } else if (action === "audio") {
            const request = ++audioRequest;
            try {
                await speakMandarin(session.card.sentence.hanzi);
            } catch (error) {
                if (active && request === audioRequest) {
                    host.querySelector("[data-sentence-message]").textContent = error.message;
                }
            }
        }
    });
    load();
    return () => {
        active = false;
        audioRequest++;
        stopSpeaking();
    };
}
