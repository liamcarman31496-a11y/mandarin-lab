import {
    startLessonReplay,
    completeReplayStage
} from "./lessons.js";

import { recordAttempt } from "./evidence.js";

/* ========================================
   MANDARIN LAB — LESSON INTERFACE
   ======================================== */

import {
    getCurriculum
} from "./curriculum.js";

import {
    startLesson,
    getLessonSession,
    completeLessonStage,
    LESSON_STATES
} from "./lessons.js";

import {
    STAGE_LABELS
} from "./instruction.js";

import {
    renderVocabularyStage,
    renderGrammarStage,
    renderComprehensionStage,
    renderGuidedProductionStage,
    renderIndependentProductionStage,
    getStageItems
} from "./lessonStages.js";

import {
    createComprehensionExercise,
    evaluateChoice,
    createGuidedProductionExercise,
    evaluateWordOrder,
    createIndependentProductionExercise,
    evaluateIndependentAnswer
} from "./exercises.js";

import {
    speakMandarin,
    stopSpeaking
} from "./audio.js";


/* ========================================
   VIEW STATE
   ======================================== */

let container = null;
let curriculum = [];
let session = null;
let mountVersion = 0;
let busy = false;
let itemIndex = 0;
let activeExercise = null;
let exerciseResult = null;
let selectedTileIds = [];
let independentAnswer = "";
let hintLevel = 0;
let composing = false;
let learningSessionId = null;
let attemptNumber = 0;
let attemptStartedAt = null;


function resetExercise() {
    activeExercise = null;
    exerciseResult = null;
    selectedTileIds = [];
    independentAnswer = "";
    hintLevel = 0;
    composing = false;
    attemptNumber = 0;
    attemptStartedAt = null;
}


function startAttemptTimer() {
    attemptNumber = 0;
    attemptStartedAt = performance.now();
}


async function persistExerciseResult(result) {
    const submittedAt = performance.now();

    const type = activeExercise.type;

    const assistance =
        type === "comprehension" ||
        type === "guided-production"
            ? "partial"
            : hintLevel === 0
                ? "none"
                : hintLevel === 1
                    ? "partial"
                    : "full";

    const skill =
        type === "comprehension"
            ? "reading-comprehension"
            : "written-production";

    const record = await recordAttempt({
        sessionId: learningSessionId,
        exerciseId: activeExercise.id,
        exerciseType: type,
        itemId: activeExercise.sentenceId,
        domain: "grammar",
        skill,
        lessonId: session.lesson.id,
        stageId: session.currentStage.id,
        attemptNumber: attemptNumber + 1,
        correct: result.correct,
        assistance,

        responseTimeMs:
            attemptStartedAt === null
                ? null
                : Math.round(
                    submittedAt - attemptStartedAt
                ),

        submittedAnswer:
            result.submittedAnswer ??
            result.selectedAnswer ??
            null,

        expectedAnswer:
            activeExercise.correctAnswer,

        metadata: {
            grammarId: activeExercise.grammarId,
            sessionMode: session.mode ?? "curriculum",
            hintLevel,
            wordBank:
                type === "guided-production",
            multipleChoice:
                type === "comprehension",
            matchedAnswer:
                result.matchedAnswer ?? null
        }
    });

    return record;
}


function isPerformanceStage() {
    return [
        "comprehension",
        "guided-production",
        "independent-production"
    ].includes(session?.currentStage?.type);
}


function canEditTiles() {
    return (
        session?.currentStage?.type ===
            "guided-production" &&
        activeExercise !== null &&
        exerciseResult?.correct !== true
    );
}


/* ========================================
   UTILITIES
   ======================================== */

function escapeHTML(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}


/* ========================================
   CURRICULUM OVERVIEW
   ======================================== */

function renderLessonCard(entry, index) {
    const {
        lesson,
        state,
        available,
        unmetPrerequisites
    } = entry;

    const completed =
        state === LESSON_STATES.COMPLETED;

    const inProgress =
        state === LESSON_STATES.IN_PROGRESS;

    const status = completed
        ? "Completed"
        : !available
            ? "Locked"
            : inProgress
                ? "In progress"
                : "Ready to begin";

    const buttonLabel = completed
        ? "Replay lesson"
        : !available
            ? "Locked"
            : inProgress
                ? "Resume lesson"
                : "Begin lesson";

    const prerequisiteNames =
        unmetPrerequisites.map(id =>
            curriculum.find(item =>
                item.lesson.id === id
            )?.lesson.title ?? id
        );

    return `
        <article class="card lesson-card
            ${available ? "" : "lesson-locked"}">

            <div class="lesson-card-header">
                <span class="eyebrow">
                    Lesson ${String(index + 1)
                        .padStart(2, "0")}
                </span>

                <span class="lesson-status">
                    ${status}
                </span>
            </div>

            <h3>${escapeHTML(lesson.title)}</h3>

            <div class="hanzi lesson-hanzi"
                 lang="zh-Hans">
                ${escapeHTML(lesson.hanzi)}
            </div>

            <p>
                ${escapeHTML(lesson.description)}
            </p>

            <div class="lesson-metadata muted">
                <span>
                    ${lesson.vocabularyIds.length}
                    vocabulary items
                </span>

                <span>
                    ${lesson.grammarIds.length}
                    grammar patterns
                </span>
            </div>

            ${!available ? `
                <p class="muted">
                    Prerequisites:
                    ${escapeHTML(
                        prerequisiteNames.join(", ")
                    )}
                </p>
            ` : ""}

            <button
                class="button button-primary"
                data-lesson-action="${completed ? "replay" : "start"}"
                data-lesson-id="${escapeHTML(lesson.id)}"
                ${!available && !completed ? "disabled" : ""}
            >
                ${buttonLabel}
            </button>
        </article>
    `;
}


function renderCurriculum() {
    const completed = curriculum.filter(entry =>
        entry.state === LESSON_STATES.COMPLETED
    ).length;

    const total = curriculum.length;

    const percent = total
        ? completed / total * 100
        : 0;

    container.innerHTML = `
        <section class="page">

            <div class="page-heading">
                <span class="eyebrow">
                    课程 · Curriculum
                </span>

                <h2>Your learning path</h2>

                <p>
                    Build your Mandarin skills
                    one step at a time.
                </p>
            </div>

            <div><button class="button button-outline" data-go="curriculum">Browse all learning tracks</button></div>
            <div class="hero-card">
                <span class="eyebrow">
                    Curriculum progress
                </span>

                <div class="hanzi" lang="zh-Hans">
                    学习之路
                </div>

                <p>Your Mandarin learning journey</p>

                <div class="progress-track">
                    <div class="progress-fill"
                         style="width: ${percent}%">
                    </div>
                </div>

                <span class="muted">
                    ${completed} of ${total}
                    lessons completed
                </span>
            </div>

            <div class="lesson-path">
                ${curriculum.map(
                    renderLessonCard
                ).join("")}

                ${!total ? `
                    <div class="card">
                        <p>No lessons available yet.</p>
                    </div>
                ` : ""}
            </div>

        </section>
    `;
}


/* ========================================
   LESSON INTRODUCTION
   ======================================== */

function renderLesson() {
    if (
        session.currentStage?.type === "vocabulary"
    ) {
        renderActiveStage(
            renderVocabularyStage(session, itemIndex)
        );

        return;
    }

    if (
        session.currentStage?.type === "grammar"
    ) {
        renderActiveStage(
            renderGrammarStage(session, itemIndex)
        );

        return;
    }

    if (
        session.currentStage?.type === "comprehension"
    ) {
        const items = getStageItems(session);
        const sentence = items[itemIndex];

        if (
            !activeExercise ||
            activeExercise.sentenceId !== sentence.id
        ) {
            activeExercise =
                createComprehensionExercise(
                    sentence,
                    session.sentences
                );

            exerciseResult = null;
            startAttemptTimer();
        }

        renderActiveStage(
            renderComprehensionStage(
                session,
                itemIndex,
                activeExercise,
                exerciseResult
            )
        );

        return;
    }

    if (
        session.currentStage?.type === "guided-production"
    ) {
        const items = getStageItems(session);
        const sentence = items[itemIndex];

        if (
            !activeExercise ||
            activeExercise.sentenceId !== sentence.id ||
            activeExercise.type !== "guided-production"
        ) {
            resetExercise();

            activeExercise =
                createGuidedProductionExercise(
                    sentence
                );

            startAttemptTimer();
        }

        renderActiveStage(
            renderGuidedProductionStage(
                session,
                itemIndex,
                activeExercise,
                selectedTileIds,
                exerciseResult
            )
        );

        return;
    }

    if (
        session.progress.state ===
            LESSON_STATES.COMPLETED
    ) {
        renderLessonComplete();
        return;
    }

    if (
        session.currentStage?.type ===
            "independent-production"
    ) {
        const items = getStageItems(session);
        const sentence = items[itemIndex];

        if (
            !activeExercise ||
            activeExercise.sentenceId !== sentence.id ||
            activeExercise.type !==
                "independent-production"
        ) {
            resetExercise();

            activeExercise =
                createIndependentProductionExercise(
                    sentence
                );

            startAttemptTimer();
        }

        renderActiveStage(
            renderIndependentProductionStage(
                session,
                itemIndex,
                activeExercise,
                independentAnswer,
                exerciseResult,
                hintLevel
            )
        );

        return;
    }

    if (
        session.currentStage?.type !== "introduction"
    ) {
        renderActiveStage(`
            <div class="card">
                <h3>
                    ${escapeHTML(
                        STAGE_LABELS[
                            session.currentStage?.type
                        ] ?? "Lesson"
                    )}
                </h3>

                <p class="muted">
                    This instructional stage is
                    under development.
                </p>
            </div>
        `);

        return;
    }

    const {
        lesson,
        stages,
        progress,
        currentStage,
        completedCount,
        totalStages,
        completionFraction
    } = session;

    container.innerHTML = `
        <section class="page">

            <div class="study-header">
                <button
                    class="button button-outline"
                    data-lesson-action="back"
                >
                    ← Curriculum
                </button>

                <span class="muted">
                    ${completedCount} / ${totalStages}
                    stages
                </span>
            </div>

            <div class="progress-track">
                <div class="progress-fill"
                     style="width:
                        ${completionFraction * 100}%">
                </div>
            </div>

            <div class="page-heading">
                <span class="eyebrow">
                    ${escapeHTML(
                        STAGE_LABELS[currentStage?.type]
                        ?? "Lesson"
                    )}
                </span>

                <h2>${escapeHTML(lesson.title)}</h2>

                <div class="hanzi lesson-hanzi"
                     lang="zh-Hans">
                    ${escapeHTML(lesson.hanzi)}
                </div>

                <p>
                    ${escapeHTML(lesson.description)}
                </p>
            </div>

            ${lesson.priorPrompt ? `<div class="card">
                <h3>Recall from an earlier lesson</h3><p>${escapeHTML(lesson.priorPrompt)}</p>
                <details><summary>Show answer</summary><p lang="zh-Hans">${escapeHTML(lesson.priorAnswer)}</p></details>
            </div>` : ""}
            ${lesson.pronunciationTip ? `<div class="card">
                <h3>Pronunciation in context</h3><p>${escapeHTML(lesson.pronunciationTip)}</p>
                <button class="button button-outline" data-go="phonetics">Explore sounds</button>
            </div>` : ""}
            <div class="card lesson-objectives">
                <h3>What you will learn</h3>

                <ul>
                    ${lesson.objectives.map(objective => `
                        <li>
                            ${escapeHTML(objective)}
                        </li>
                    `).join("")}
                </ul>
            </div>

            <div class="card lesson-stage-list">
                <h3>Lesson structure</h3>

                ${stages.map((stage, index) => `
                    <div class="lesson-stage-row">
                        <span class="lesson-stage-number">
                            ${progress.completedStages
                                .includes(stage.id)
                                ? "✓"
                                : index + 1}
                        </span>

                        <span>
                            ${escapeHTML(
                                STAGE_LABELS[stage.type]
                            )}
                        </span>

                        ${stage.id === currentStage?.id
                            ? `<span class="muted">
                                Current
                               </span>`
                            : ""}
                    </div>
                `).join("")}
            </div>

            <button
                class="button button-primary button-full"
                data-lesson-action="complete-stage"
            >
                Begin learning
            </button>

        </section>
    `;
}


/* ========================================
   INTERACTION
   ======================================== */

function renderActiveStage(content) {
    container.innerHTML = `
        <section class="page">

            <div class="study-header">
                <button
                    class="button button-outline"
                    data-lesson-action="back"
                >
                    ← Curriculum
                </button>

                <span class="muted">
                    ${session.mode === "replay"
                        ? "Replay · "
                        : ""}
                    Stage ${session.currentStageIndex + 1}
                    of ${session.totalStages}
                </span>
            </div>

            <div class="progress-track">
                <div class="progress-fill"
                     style="width:
                        ${session.completionFraction * 100}%">
                </div>
            </div>

            ${content}

        </section>
    `;
}


function renderLessonComplete() {
    container.innerHTML = `
        <section class="page">

            <div class="hero-card">

                <span class="eyebrow">
                    ${session.mode === "replay"
                        ? "Replay complete"
                        : "Lesson complete"}
                </span>

                <div class="hanzi" lang="zh-Hans">
                    学习完成！
                </div>

                <h2>
                    ${escapeHTML(session.lesson.title)}
                </h2>

                <p>
                    You have completed every
                    instructional stage.
                </p>

                <div class="progress-track">
                    <div class="progress-fill"
                         style="width: 100%">
                    </div>
                </div>

                <span class="muted">
                    ${session.completedCount} of
                    ${session.totalStages}
                    stages completed
                </span>

            </div>

            <div class="card lesson-objectives">

                <h3>Keep building your skills</h3>

                <p>
                    Continue reviewing vocabulary
                    and practicing sentence production
                    to strengthen long-term retention.
                </p>

                <p class="muted">
                    Use a new combination to check what you can retrieve.
                </p>
                <button class="button button-outline" data-go="practice">Practise new sentences</button>

            </div>

            <button
                class="button button-primary button-full"
                data-lesson-action="back"
            >
                Return to curriculum
            </button>

        </section>
    `;
}


function handleInput(event) {
    if (event.target.id === "production-input") {
        independentAnswer = event.target.value;
    }
}


function handleCompositionStart(event) {
    if (event.target.id === "production-input") {
        composing = true;
    }
}


function handleCompositionEnd(event) {
    if (event.target.id === "production-input") {
        composing = false;
        independentAnswer = event.target.value;
    }
}


function canEditIndependentAnswer() {
    return (
        session?.currentStage?.type ===
            "independent-production" &&
        activeExercise !== null &&
        exerciseResult?.correct !== true &&
        !composing
    );
}


async function handleClick(event) {
    const button = event.target.closest(
        "[data-lesson-action]"
    );

    if (!button || busy || !container) {
        return;
    }

    const activeContainer = container;
    const version = mountVersion;

    function stillMounted() {
        return container === activeContainer &&
            mountVersion === version &&
            activeContainer.isConnected;
    }

    if (
        button.dataset.lessonAction === "speak"
    ) {
        try {
            await speakMandarin(
                button.dataset.speak
            );
        } catch (error) {
            console.error(error);
        }

        return;
    }

    if (composing) {
        return;
    }

    busy = true;
    button.disabled = true;

    stopSpeaking();

    try {
        switch (button.dataset.lessonAction) {
            case "replay": {
                const lessonId =
                    button.dataset.lessonId;

                const loadedSession =
                    await startLessonReplay(lessonId);

                if (!stillMounted()) {
                    return;
                }

                session = loadedSession;
                learningSessionId = crypto.randomUUID();
                itemIndex = 0;
                resetExercise();

                renderLesson();

                window.scrollTo(0, 0);
                break;
            }

            case "start": {
                const lessonId =
                    button.dataset.lessonId;

                await startLesson(lessonId);

                const loadedSession =
                    await getLessonSession(lessonId);

                if (!stillMounted()) {
                    return;
                }

                session = loadedSession;
                learningSessionId = crypto.randomUUID();
                itemIndex = 0;
                resetExercise();

                renderLesson();

                window.scrollTo(0, 0);
                break;
            }

            case "answer-choice": {
                if (
                    session?.currentStage?.type !==
                        "comprehension" ||
                    !activeExercise ||
                    exerciseResult?.correct
                ) {
                    break;
                }

                const result = evaluateChoice(
                    activeExercise,
                    button.dataset.choiceId
                );

                await persistExerciseResult(result);

                if (!stillMounted()) {
                    return;
                }

                attemptNumber++;
                exerciseResult = result;
                renderLesson();
                attemptStartedAt = performance.now();
                break;
            }

            case "select-tile": {
                if (!canEditTiles()) {
                    break;
                }

                const tileId = button.dataset.tileId;

                const exists =
                    activeExercise.wordBank.some(
                        tile => tile.id === tileId
                    );

                if (
                    exists &&
                    !selectedTileIds.includes(tileId)
                ) {
                    selectedTileIds.push(tileId);
                    exerciseResult = null;
                }

                renderLesson();
                break;
            }

            case "remove-tile": {
                if (!canEditTiles()) {
                    break;
                }

                selectedTileIds =
                    selectedTileIds.filter(
                        id => id !== button.dataset.tileId
                    );

                exerciseResult = null;

                renderLesson();
                break;
            }

            case "reset-tiles": {
                if (!canEditTiles()) {
                    break;
                }

                selectedTileIds = [];
                exerciseResult = null;

                renderLesson();
                break;
            }

            case "check-word-order": {
                if (!canEditTiles()) {
                    break;
                }

                if (
                    selectedTileIds.length !==
                    activeExercise.correctTokens.length
                ) {
                    throw new Error(
                        "Complete the sentence first."
                    );
                }

                const result = evaluateWordOrder(
                    activeExercise,
                    selectedTileIds
                );

                await persistExerciseResult(result);

                if (!stillMounted()) {
                    return;
                }

                attemptNumber++;
                exerciseResult = result;
                renderLesson();
                attemptStartedAt = performance.now();
                break;
            }

            case "show-hint": {
                if (!canEditIndependentAnswer()) {
                    break;
                }

                hintLevel = Math.max(hintLevel, 1);

                renderLesson();
                break;
            }

            case "show-answer": {
                if (!canEditIndependentAnswer()) {
                    break;
                }

                hintLevel = 2;

                renderLesson();
                break;
            }

            case "check-independent-answer": {
                if (!canEditIndependentAnswer()) {
                    break;
                }

                const input = container.querySelector(
                    "#production-input"
                );

                if (input) {
                    independentAnswer = input.value;
                }

                const result =
                    evaluateIndependentAnswer(
                        activeExercise,
                        independentAnswer
                    );

                if (!result.complete) {
                    button.disabled = false;
                    input?.focus();
                    break;
                }

                await persistExerciseResult(result);

                if (!stillMounted()) {
                    return;
                }

                attemptNumber++;

                exerciseResult = {
                    ...result,
                    hintLevel,
                    assistance:
                        hintLevel === 0
                            ? "none"
                            : hintLevel === 1
                                ? "partial"
                                : "full"
                };

                renderLesson();
                attemptStartedAt = performance.now();
                break;
            }

            case "next-item": {
                if (
                    isPerformanceStage() &&
                    !exerciseResult?.correct
                ) {
                    throw new Error(
                        "Answer correctly before advancing."
                    );
                }

                const items = getStageItems(session);

                itemIndex = Math.min(
                    itemIndex + 1,
                    items.length - 1
                );

                resetExercise();
                renderLesson();
                break;
            }

            case "previous-item": {
                itemIndex = Math.max(
                    0,
                    itemIndex - 1
                );

                renderLesson();
                break;
            }

            case "complete-stage": {
                if (isPerformanceStage()) {
                    const items = getStageItems(session);

                    if (
                        !exerciseResult?.correct ||
                        itemIndex !== items.length - 1
                    ) {
                        throw new Error(
                            "Complete all questions first."
                        );
                    }
                }

                const lessonId = session.lesson.id;
                const stageId = session.currentStage.id;

                let updatedSession;

                if (session.mode === "replay") {
                    updatedSession = completeReplayStage(
                        session,
                        stageId
                    );
                } else {
                    await completeLessonStage(
                        lessonId,
                        stageId
                    );

                    updatedSession =
                        await getLessonSession(lessonId);
                }

                if (!stillMounted()) {
                    return;
                }

                session = updatedSession;
                itemIndex = 0;
                resetExercise();

                renderLesson();

                window.scrollTo(0, 0);
                break;
            }

            case "back": {
                const updated =
                    await getCurriculum();

                if (!stillMounted()) {
                    return;
                }

                curriculum = updated;
                session = null;
                learningSessionId = null;
                resetExercise();

                renderCurriculum();

                window.scrollTo(0, 0);
                break;
            }
        }
    } catch (error) {
        console.error(error);

        if (stillMounted()) {
            alert(error.message);
            button.disabled = false;
        }
    } finally {
        if (stillMounted()) {
            busy = false;
        }
    }
}


/* ========================================
   PAGE LIFECYCLE
   ======================================== */

export async function mountLessons(element, { lesson } = {}) {
    unmountLessons();

    const version = mountVersion;

    const records = await getCurriculum();

    if (
        version !== mountVersion ||
        !element.isConnected
    ) {
        return;
    }

    container = element;
    curriculum = records;
    session = null;
    busy = false;

    container.addEventListener(
        "click",
        handleClick
    );

    container.addEventListener(
        "input",
        handleInput
    );

    container.addEventListener(
        "compositionstart",
        handleCompositionStart
    );

    container.addEventListener(
        "compositionend",
        handleCompositionEnd
    );

    renderCurriculum();
    if (lesson) {
        const button = [...element.querySelectorAll("[data-lesson-id]")]
            .find(item => item.dataset.lessonId === lesson && !item.disabled);
        button?.click();
    }
}


export function unmountLessons() {
    mountVersion++;

    if (container) {
        container.removeEventListener(
            "click",
            handleClick
        );

        container.removeEventListener(
            "input",
            handleInput
        );

        container.removeEventListener(
            "compositionstart",
            handleCompositionStart
        );

        container.removeEventListener(
            "compositionend",
            handleCompositionEnd
        );
    }

    container = null;
    curriculum = [];
    session = null;
    learningSessionId = null;
    busy = false;
    itemIndex = 0;
    resetExercise();
}
