import { getAllRecords, openDatabase } from "./database.js";
import { getAttempts, recordAttempt } from "./evidence.js";
import { speakMandarin, stopSpeaking } from "./audio.js";
import { EVIDENCE_STAGES as STAGES, getCompetency } from "./competencies.js";
import { competencyEvidence, summarizeCompetencyEvidence } from "./competencyEvidence.js";
import { renderPitchContour } from "./toneReferenceView.js";
import { CURRICULUM_TRACKS, PHONETICS_LESSONS } from "./phoneticsCurriculumData.js";
import { getPhoneticsActivities, getPhoneticsLesson, mapCurriculumEvidence, phoneticsProgress,
    priorRetrieval, RETRIEVAL_DELAY_MS } from "./curriculumPlan.js";

const diagramSets = {
    "phon.pitch": [[1, "High and level"], [2, "Rising"]],
    "phon.transitions": [[[2, 1], "Rise into a high shelf"], [[1, 2], "Rise within syllable two"]],
    "phon.third-tone": [[["low", 1], "Low third before Tone 1"], [[4, 1], "Falling fourth before Tone 1"]],
    "phon.neutral": [[[1, 5], "Neutral after Tone 1"], [["low", 5], "Neutral after a low third tone"]]
};

export function renderCurriculumStudy() {
    return `<section class="page curriculum-study">
        <header class="page-heading"><span class="eyebrow">课程 · Study path</span>
            <h2>Mandarin study path</h2>
            <div class="phonetics-actions">
                <button class="button button-outline" data-go="phonetics">Sound references</button>
                <button class="button button-outline" data-go="lessons">Pack lessons</button>
            </div>
        </header>
        <div data-study-host aria-busy="true"><p role="status">Loading lesson progress…</p></div>
    </section>`;
}

// Read and update within one transaction, so two windows cannot downgrade a
// completed lesson or replace its original completion timestamp.
async function saveProgress(lessonId, state, exposure) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction("progress", "readwrite");
        const store = transaction.objectStore("progress");
        const id = `phonetics-lesson:${lessonId}`;
        const read = store.get(id);
        let record;
        read.onsuccess = () => {
            const previous = read.result;
            const now = new Date().toISOString();
            record = {
                id, itemId: lessonId, itemType: "phonetics-lesson",
                startedAt: previous?.startedAt ?? now,
                state: previous?.state === "completed" ? "completed" : state,
                completedAt: previous?.completedAt ?? (state === "completed" ? now : null),
                metadata: { competency: exposure }
            };
            store.put(record);
        };
        transaction.oncomplete = () => resolve(record);
        transaction.onabort = () => reject(transaction.error ?? new Error("Lesson progress was not saved."));
    });
}

function evidenceSummary(attempts, progress) {
    const summary = summarizeCompetencyEvidence([...mapCurriculumEvidence(attempts), ...progress.values()]);
    const cutoff = Date.now() - 14 * 86_400_000;
    const recent = summarizeCompetencyEvidence(mapCurriculumEvidence(attempts.filter(record =>
        Date.parse(record.recordedAt) >= cutoff
    )));
    return `<details><summary>Evidence by competency</summary>
        <p class="muted">Observed results are specific to these tasks. Listening uses provisional browser speech.</p>
        ${[...summary].length ? [...summary].map(([id, stages]) => `
            <p><strong>${getCompetency(id).title}</strong> · ${Object.entries(stages).map(([stage, count]) =>
                `${stage.replaceAll("-", " ")}: ${count.correct === undefined ? count.observations : `${count.correct}/${count.observations}`}`
            ).join(" · ")} <span class="muted">· ${Object.values(recent.get(id) ?? {}).reduce(
                (total, stage) => total + stage.observations, 0)} observations in the last 14 days</span></p>`).join("") : "<p>Insufficient evidence so far. Try a lesson check or a Listening Lab session.</p>"}
    </details>`;
}

function listeningLink(lesson, mode, label, target) {
    return `<button class="button button-outline" data-go="listening" data-mode="${mode}" data-origin="${lesson.id}"
        ${target ? `data-target-position="${target.position}" data-target-tone="${target.tone}"
            data-target-neighbor="${target.neighbor}" data-target-other="${target.confusedWith}"` : ""}>${label}</button>`;
}

export function mountCurriculumStudy(container, options = {}) {
    const page = container.querySelector(".curriculum-study");
    const host = page.querySelector("[data-study-host]");
    let active = true;
    let busy = false;
    let lesson = getPhoneticsLesson(options.lesson);
    let attempts = [];
    let progress = new Map();
    let run;
    let diagram = 0;
    let audioToken = 0;

    function resetCheck(review = false) {
        run = { id: crypto.randomUUID(), phase: review ? "check" : "read", hint: false, answer: null,
            startedAt: performance.now(), review };
    }

    function renderIndex() {
        host.innerHTML = `<div class="curriculum-tracks">
            ${CURRICULUM_TRACKS.map(track => `<article class="card"><h3>${track.title}</h3>
                ${track.units.map(unit => unit.lessonIds.length ? `<details class="curriculum-unit" open>
                    <summary>${unit.title}</summary><ul>
                    ${unit.lessonIds.map(id => {
                        const item = getPhoneticsLesson(id);
                        const state = progress.get(id)?.state;
                        return `<li><button class="button button-outline"
                            data-study-action="open" data-lesson="${id}">${item.title}</button>
                            ${state ? `<span class="muted">${state === "completed" ? "Completed" : "In progress"}</span>` : ""}</li>`;
                    }).join("")}</ul></details>` : `<p>${unit.title}</p>`).join("")}
                ${track.destination ? `<button class="button button-outline" data-go="${track.destination}">Open ${track.title === "Vocabulary" ? "Vocabulary" : "Lessons"}</button>` : ""}
            </article>`).join("")}
            <article class="card">${evidenceSummary(attempts, progress)}</article>
        </div>`;
    }

    function renderLesson(focus = "") {
        const { assessment, practice } = getPhoneticsActivities(lesson);
        const quiz = assessment.activity;
        const studied = progress.get(lesson.id)?.state === "completed";
        const pending = lesson.prerequisiteIds.map(getPhoneticsLesson)
            .filter(item => progress.get(item.id)?.state !== "completed");
        const next = PHONETICS_LESSONS[PHONETICS_LESSONS.indexOf(lesson) + 1];
        const diagrams = diagramSets[lesson.id];
        const reading = run.phase === "read";
        const feedback = run.phase === "feedback";
        const score = feedback ? run.answer === quiz.correct : false;
        host.innerHTML = `<article class="card curriculum-lesson">
            <button class="button button-outline" data-study-action="index">All lessons</button>
            <h3 tabindex="-1">${lesson.title}</h3>
            <p>${lesson.objective}</p>
            <p class="muted">${lesson.competencyIds.map(id => getCompetency(id).title).join(" · ")}</p>
            ${pending.length && reading ? `<details><summary>Suggested background</summary>
                <div class="phonetics-actions">${pending.map(item => `<button class="button button-outline" data-study-action="open"
                    data-lesson="${item.id}">${item.title}</button>`).join("")}</div></details>` : ""}
            ${reading ? `
                <p>${lesson.explanation}</p>
                ${diagrams ? `<div class="phonetics-actions">${diagrams.map(([, label], index) =>
                    `<button class="button button-outline" aria-pressed="${diagram === index}" data-study-action="diagram" data-index="${index}">${label}</button>`).join("")}</div>
                    ${renderPitchContour([diagrams[diagram][0]].flat())}<p class="muted">Schematic relative pitch over time.</p>` : ""}
                ${lesson.examples.length ? `<ul class="study-examples">${lesson.examples.map(([word, pinyin], index) =>
                    `<li><button aria-label="Play ${word}, ${pinyin}" class="button button-outline"
                        data-study-action="audio" data-index="${index}"><span lang="zh-Hans">${word}</span> · ${pinyin} · Play</button></li>`).join("")}</ul>` : ""}
                <div class="phonetics-actions"><button class="button button-outline" data-go="${lesson.reference}">Open interactive reference</button>
                    ${practice ? listeningLink(lesson, practice.activity.category, "Practise in Listening Lab", practice.activity.target) : ""}
                    ${practice?.activity.followUp ? listeningLink(lesson, practice.activity.followUp, "Try the follow-up") : ""}
                </div>
                <p class="muted">Audio uses provisional browser speech.</p>
                <button class="button button-primary" data-study-action="check">${studied ? "Replay retrieval check" : "Try retrieval check"}</button>
            ` : `
                <h4 tabindex="-1" data-study-question>${quiz.question}</h4>
                ${feedback ? `<div class="listening-feedback"><strong role="status">${score ? "Correct" : "Review this distinction"}</strong>
                    <p>Your choice · ${quiz.answers[run.answer]}<br>Answer · ${quiz.answers[quiz.correct]}</p>
                    <p>${quiz.feedback}</p></div>
                    <div class="phonetics-actions"><button class="button button-primary" data-study-action="complete">${studied ? "Return to lesson" : "Finish lesson"}</button>
                    ${next ? `<button class="button button-outline" data-study-action="open" data-lesson="${next.id}">Next · ${next.title}</button>` : ""}</div>
                ` : `
                    <div class="phonetics-actions">${quiz.answers.map((answer, index) =>
                    `<button class="button button-outline" data-study-action="answer" data-index="${index}">${answer}</button>`).join("")}</div>
                    <button class="button button-outline" data-study-action="cue" ${run.hint ? "disabled" : ""}>Show a cue</button>
                    ${run.hint ? `<p>${lesson.explanation}</p>` : ""}
                `}
            `}
            <p class="muted" data-study-status role="status"></p>
        </article>`;
        if (focus) host.querySelector(focus)?.focus();
    }

    function status(text) {
        host.querySelector("[data-study-status]").textContent = text;
    }

    async function save(state) {
        const descriptor = competencyEvidence("phonetics.knowledge", STAGES.EXPOSURE, "instruction");
        const record = await saveProgress(lesson.id, state, descriptor);
        progress.set(record.itemId, record);
    }

    async function load() {
        try {
            const [records, events] = await Promise.all([getAllRecords("progress"), getAttempts()]);
            if (!active) return;
            progress = phoneticsProgress(records);
            attempts = events;
            host.setAttribute("aria-busy", "false");
            if (lesson) {
                resetCheck(options.review === "true");
                renderLesson();
            } else renderIndex();
        } catch {
            if (active) {
                host.setAttribute("aria-busy", "false");
                host.innerHTML = '<p role="alert">Study progress could not be loaded.</p><button class="button button-outline" data-study-action="load">Retry</button>';
            }
        }
    }

    page.addEventListener("click", async event => {
        const button = event.target.closest("[data-study-action]");
        if (!button || !active || busy) return;
        const { studyAction: action, index, lesson: id } = button.dataset;
        if (action === "load") {
            busy = true;
            await load();
            busy = false;
            return;
        }
        const request = ++audioToken;
        stopSpeaking();
        if (action === "index") {
            lesson = null;
            renderIndex();
        } else if (action === "open") {
            lesson = getPhoneticsLesson(id);
            resetCheck();
            diagram = 0;
            renderLesson("h3");
        } else if (action === "diagram") {
            diagram = Number(index);
            renderLesson(`[data-index="${index}"][data-study-action="diagram"]`);
        } else if (action === "audio") {
            status("Playing…");
            try {
                await speakMandarin(lesson.examples[Number(index)][0]);
                if (active && request === audioToken) status("");
            } catch (error) {
                if (active && request === audioToken) status(error.message);
            }
        } else if (action === "cue") {
            run.hint = true;
            renderLesson("[data-study-question]");
        } else {
            busy = true;
            // Block all other exercise controls until the transaction settles.
            const controls = [...host.querySelectorAll("button:not([disabled])")];
            controls.forEach(control => { control.disabled = true; });
            status("Saving…");
            try {
                if (action === "check") {
                    if (!progress.has(lesson.id)) await save("in-progress");
                    if (active) {
                        resetCheck();
                        run.phase = "check";
                        renderLesson("[data-study-question]");
                    }
                } else if (action === "complete") {
                    if (progress.get(lesson.id)?.state !== "completed") await save("completed");
                    if (active) {
                        resetCheck();
                        renderLesson("h3");
                        status("Lesson completed.");
                    }
                } else if (action === "answer") {
                    const { assessment } = getPhoneticsActivities(lesson);
                    const quiz = assessment.activity;
                    const answer = Number(index);
                    const prior = run.review && priorRetrieval(attempts, quiz.id);
                    const unseen = lesson.id === "phon.yi-bu" && !attempts.some(attempt => attempt.itemId === quiz.id);
                    const stage = run.hint ? STAGES.SUPPORTED : prior ? STAGES.RETENTION
                        : unseen ? STAGES.TRANSFER : STAGES.INDEPENDENT;
                    const evidence = competencyEvidence(assessment.competencyId, stage, "pronunciation-concept",
                        prior ? { priorAttemptId: prior.id, minimumDelayMs: RETRIEVAL_DELAY_MS }
                            : { noveltyScope: "Apply the worked 不 example to a different phrase." });
                    const record = await recordAttempt({
                        id: `phonetics-assessment:${run.id}`, sessionId: run.id,
                        exerciseId: quiz.id, itemId: quiz.id, exerciseType: "phonetics-concept",
                        domain: "phonetics", skill: "pronunciation-concept", lessonId: lesson.id,
                        stageId: assessment.id, attemptNumber: 1, correct: answer === quiz.correct,
                        assistance: run.hint ? "partial" : "none",
                        responseTimeMs: Math.round(performance.now() - run.startedAt),
                        submittedAnswer: String(answer), expectedAnswer: String(quiz.correct),
                        metadata: { competency: evidence }
                    });
                    attempts.push(record);
                    if (active) {
                        run.phase = "feedback";
                        run.answer = answer;
                        renderLesson("[data-study-question]");
                    }
                }
            } catch {
                if (active) {
                    controls.forEach(control => { control.disabled = false; });
                    status("Could not save. Select the same action to retry.");
                    button.focus();
                }
            } finally {
                busy = false;
            }
        }
    });
    load();
    return () => {
        active = false;
        audioToken++;
        stopSpeaking();
    };
}
