import {
    getCurriculumProgress,
    LESSON_STATES
} from "./modules/lessons.js";

import {
    getAttempts
} from "./modules/evidence.js";

/* ========================================
   MANDARIN LAB — MAIN APPLICATION
   ======================================== */

import {
    openDatabase,
    getRecord,
    getAllRecords
} from "./modules/database.js";

import {
    importPackFromURL
} from "./modules/content.js";

import {
    mountVocabulary,
    unmountVocabulary
} from "./modules/vocabulary.js";

import {
    stopSpeaking
} from "./modules/audio.js";

import {
    mountLessons,
    unmountLessons
} from "./modules/lessonView.js";


import {
    getReviewQueue
} from "./modules/reviewQueue.js";


import {
    renderInitials,
    handleInitialsClick
} from "./modules/initialsView.js";

import {
    renderFinals,
    handleFinalsClick
} from "./modules/finalsView.js";

import {
    renderSyllables,
    mountSyllables,
    unmountSyllables
} from "./modules/syllablesView.js";


import { renderTones, mountTones } from "./modules/toneReferenceView.js";
import { renderListening, mountListening } from "./modules/listeningView.js";

import { renderCurriculumStudy, mountCurriculumStudy } from "./modules/curriculumStudyView.js";
import { renderDailyStudy, mountDailyStudy } from "./modules/dailyStudyView.js";
import { renderSentencePractice, mountSentencePractice } from "./modules/sentencePracticeView.js";
import { buildSentencePractice } from "./modules/sentencePractice.js";
import { phoneticsProgress, mapCurriculumEvidence } from "./modules/curriculumPlan.js";

import { renderBackup, mountBackup } from "./modules/backupView.js";
import { loadStudyDuration } from "./modules/studySettings.js";
import { checkForAppUpdate, initializeMobileShell, subscribePwa } from "./modules/pwaClient.js";

import { loadAudioPreferences } from "./modules/audioPreferences.js";
import { renderAudioPreferences, mountAudioPreferences } from "./modules/audioPreferencesView.js";
import { createStudyTracker, installStudyTracking, STUDY_ROUTES } from "./modules/studyTime.js";
import { loadStudyGoals, STUDY_GOALS } from "./modules/studyPace.js";
import { renderCompactPace, renderStudyPace, mountStudyPace } from "./modules/studyPaceView.js";
import { summarizeCompetencyEvidence } from "./modules/competencyEvidence.js";
import { PHONETICS_LESSONS } from "./modules/phoneticsCurriculumData.js";

const tracker = createStudyTracker();
const pageContent = document.getElementById("page-content");

const navButtons = document.querySelectorAll(
    ".nav-button"
);

let currentPage = "today";
let navigationId = 0;
let unmountPhoneticsPage = null;

let dailyInputs = {};
let paceInputs;
let restoringData = false;

let statistics = {
    attemptsToday: 0,
    exercisesToday: 0,
    vocabulary: 0,
    lessons: 0,
    completedLessons: 0,
    due: 0,
    newAvailable: 0,
    newIntroduced: 0,
    newLimit: 10,
    scheduled: 0,
    reviewsToday: 0,
    wordsReviewedToday: 0,
    nextDueAt: null
};


/* ========================================
   INITIALIZATION
   ======================================== */

async function initialize() {
    pageContent.innerHTML = `
        <section class="page">
            <div class="card">
                <h3>Preparing Mandarin Lab...</h3>
                <p class="muted">
                    Loading your learning library.
                </p>
            </div>
        </section>
    `;

    try {
        await openDatabase();
        await loadAudioPreferences();

        const starterPack = await getRecord(
            "packs",
            "mandarin-001"
        );

        if (!starterPack || starterPack.version < 2) {
            await importPackFromURL(
                "./content/mandarin-001.json"
            );
        }

        await refreshStatistics();

        navButtons.forEach(button => {
            button.disabled = false;
        });

        await navigate("today");

    } catch (error) {
        console.error(error);

        pageContent.innerHTML = `
            <section class="page">
                <div class="card">
                    <h3>Unable to initialize Mandarin Lab</h3>
                    <p class="muted">
                        Please refresh the page and try again.
                    </p>
                </div>
            </section>
        `;
    }
}


async function refreshStatistics() {
    const requestId = navigationId;
    const now = new Date();

    const dayStart = new Date(now);
    dayStart.setHours(0, 0, 0, 0);

    const [
        words,
        curriculum,
        reviews,
        queue,
        attempts,
        progressRecords,
        studyDuration, goals, time
    ] = await Promise.all([
        getAllRecords("vocabulary"),
        getCurriculumProgress(),
        getAllRecords("reviews"),
        getReviewQueue({ now }),
        getAttempts(),
        getAllRecords("progress"),
        loadStudyDuration().catch(() => 20),
        loadStudyGoals().catch(() => STUDY_GOALS),
        getAllRecords("study")
    ]);

    if (requestId !== navigationId) return;
    const todayAttempts = attempts.filter(attempt =>
        new Date(attempt.recordedAt) >= dayStart &&
        new Date(attempt.recordedAt) <= now
    );

    const completedLessons = curriculum.filter(
        entry => entry.state === LESSON_STATES.COMPLETED
    ).length;

    const todayReviews = reviews.filter(review =>
        review.itemType === "vocabulary" &&
        review.skill === "recognition" &&
        new Date(review.reviewedAt) >= dayStart &&
        new Date(review.reviewedAt) <= now
    );

    const states = new Map(curriculum.map(entry => [entry.lesson.id, entry.state]));
    const sentencePreview = buildSentencePractice({ words, lessons: curriculum.map(entry => entry.lesson),
        progress: progressRecords, attempts }, { size: 1 });
    const phonetics = phoneticsProgress(progressRecords);
    const overdue = queue.due.filter(card => new Date(card.progress.nextReviewAt) < dayStart).length;
    paceInputs = { goals, time, completed: completedLessons, lessonCount: curriculum.length,
        phoneticsCompleted: PHONETICS_LESSONS.filter(lesson => phonetics.get(lesson.id)?.state === "completed").length,
        phoneticsCount: PHONETICS_LESSONS.length, reviewsToday: new Set(todayReviews.map(row => row.itemId)).size,
        dueToday: queue.counts.due - overdue, overdue,
        competencies: summarizeCompetencyEvidence(mapCurriculumEvidence(attempts)) };
    dailyInputs = {
        studyDuration, goals,
        sentenceAvailable: sentencePreview.available > 0,
        due: queue.counts.due, attempts, progress: phonetics,
        packLessons: curriculum.map(entry => ({
            ...entry,
            available: entry.state !== LESSON_STATES.NOT_STARTED ||
                (entry.lesson.prerequisiteLessonIds ?? []).every(id => states.get(id) === LESSON_STATES.COMPLETED)
        }))
    };

    statistics = {
        ...statistics,

        vocabulary: words.length,
        lessons: curriculum.length,
        completedLessons,

        attemptsToday: todayAttempts.length,

        exercisesToday: new Set(
            todayAttempts.map(attempt =>
                attempt.exerciseId
            )
        ).size,

        due: queue.counts.due,
        newAvailable: queue.queue.length - queue.due.length,
        newIntroduced: queue.dailyNew.introduced,
        newLimit: queue.dailyNew.limit,
        scheduled: queue.counts.scheduled,

        reviewsToday: todayReviews.length,

        wordsReviewedToday: new Set(
            todayReviews.map(review => review.itemId)
        ).size,

        nextDueAt: queue.nextDueAt
    };
}


/* ========================================
   TODAY DASHBOARD
   ======================================== */

function renderToday() {
    const available =
        statistics.due + statistics.newAvailable;

    const newProgress = statistics.newLimit
        ? Math.min(
            100,
            statistics.newIntroduced /
            statistics.newLimit * 100
        )
        : 0;

    const nextReview = statistics.nextDueAt
        ? new Date(
            statistics.nextDueAt
        ).toLocaleString([], {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit"
        })
        : null;

    return `
        <section class="page">
            <div class="page-heading">
                <span class="eyebrow">
                    每日学习 · Daily learning
                </span>

                <h2>Welcome back, Liam.</h2>

                <p>
                    Build your Mandarin, one day at a time.
                </p>
            </div>

            ${renderCompactPace(paceInputs)}
            ${renderDailyStudy()}
            <div class="hero-card">
                <span class="eyebrow">
                    Today's study
                </span>

                <div class="hanzi" lang="zh-Hans">
                    每天进步一点
                </div>

                <p>Improve a little every day.</p>

                <div class="daily-study-counts">
                    <div>
                        <strong>${statistics.due}</strong>
                        <span>Due reviews</span>
                    </div>

                    <div>
                        <strong>${statistics.newAvailable}</strong>
                        <span>New cards</span>
                    </div>

                    <div>
                        <strong>${statistics.reviewsToday}</strong>
                        <span>Reviewed today</span>
                    </div>
                </div>

                <span class="muted">
                    Daily new vocabulary:
                    ${statistics.newIntroduced} /
                    ${statistics.newLimit}
                </span>

                <div class="progress-track">
                    <div class="progress-fill"
                         style="width: ${newProgress}%">
                    </div>
                </div>

                <span class="muted">
                    ${statistics.wordsReviewedToday}
                    distinct words reviewed today.
                </span>

                ${nextReview ? `
                    <span class="muted">
                        Next scheduled review: ${nextReview}
                    </span>
                ` : ""}

                <button
                    class="button button-secondary"
                    data-go="vocabulary"
                >
                    ${available
                        ? `Study ${available} available cards →`
                        : "View vocabulary →"}
                </button>
            </div>

            <div class="card">
                <span class="eyebrow">
                    Learning activity today
                </span>

                <h2>${statistics.attemptsToday}</h2>

                <p>Exercise attempts</p>

                <p class="muted">
                    ${statistics.exercisesToday}
                    distinct exercises practiced today.
                    Includes corrections and assisted answers.
                </p>

                <p class="muted">
                    Vocabulary card reviews are tracked separately.
                </p>
            </div>

            <section>
                <div class="section-heading">
                    <h3>Your training</h3>
                </div>

                <div class="card-grid">
                    <div class="card">
                        <span class="eyebrow">
                            Vocabulary
                        </span>

                        <h2>${statistics.vocabulary}</h2>

                        <p class="muted">
                            Words in your library
                        </p>

                        <button
                            class="button button-outline"
                            data-go="vocabulary"
                        >
                            Study vocabulary
                        </button>
                    </div>

                    <div class="card">
                        <span class="eyebrow">
                            Lessons
                        </span>

                        <h2>
                            ${statistics.completedLessons}
                            / ${statistics.lessons}
                        </h2>

                        <p class="muted">
                            Lessons completed
                        </p>

                        <div class="progress-track">
                            <div class="progress-fill"
                                 style="width: ${
                                     statistics.lessons
                                         ? statistics.completedLessons /
                                           statistics.lessons * 100
                                         : 0
                                 }%">
                            </div>
                        </div>

                        <button
                            class="button button-outline"
                            data-go="lessons"
                        >
                            View learning path
                        </button>
                    </div>

                    <div class="card">
                        <span class="eyebrow">
                            Pinyin & Phonetics
                        </span>

                        <h2 class="hanzi" lang="zh-Hans">
                            语音
                        </h2>

                        <p class="muted">
                            Master the sounds of Mandarin
                        </p>

                        <button
                            class="button button-outline"
                            data-go="phonetics"
                        >
                            Explore sounds
                        </button>
                    </div>

                    <div class="card">
                        <span class="eyebrow">
                            Sentence practice
                        </span>

                        <h2 class="hanzi" lang="zh-Hans">
                            造句
                        </h2>

                        <p class="muted">
                            Build your own sentences
                        </p>

                        <button
                            class="button button-outline"
                            data-go="practice"
                        >
                            Practice
                        </button>
                    </div>

                    <div class="card">
                        <span class="eyebrow">
                            Learning library
                        </span>

                        <h2 class="hanzi" lang="zh-Hans">
                            书库
                        </h2>

                        <p class="muted">
                            Manage your learning content
                        </p>

                        <button
                            class="button button-outline"
                            data-go="library"
                        >
                            Open library
                        </button>
                    </div>
                </div>
            </section>
        </section>
    `;
}


/* ========================================
   PLACEHOLDER PAGES
   ======================================== */

function renderPlaceholder(title, hanzi, description) {
    return `
        <section class="page">
            <div class="page-heading">
                <h2>${title}</h2>
                <p>${description}</p>
            </div>

            <div class="flashcard">
                <div class="hanzi" lang="zh-Hans">
                    ${hanzi}
                </div>

                <p class="muted">
                    This module is under development.
                </p>
            </div>
        </section>
    `;
}


function renderPhonetics() {
    const sections = [
        {
            hanzi: "声母",
            title: "Initials",
            page: "initials",
            description: "Consonants, articulation and aspiration.",
            example: "b · p · m · f"
        },
        {
            hanzi: "韵母",
            title: "Finals",
            page: "finals",
            description: "Vowels, glides and nasal endings.",
            example: "a · ai · ang"
        },
        {
            hanzi: "拼音",
            title: "Syllable chart",
            page: "syllables",
            description: "Explore valid Pinyin combinations.",
            example: "ba · zhi · xue"
        },
        {
            hanzi: "声调",
            title: "Tones",
            page: "tones",
            description: "Pitch patterns and tone combinations.",
            example: "mā · má · mǎ · mà"
        },
        {
            hanzi: "辨音",
            title: "Listening Lab",
            page: "listening",
            description: "Learn to distinguish Mandarin sounds.",
            example: "zhī · zī"
        },
        {
            hanzi: "发音",
            title: "Pronunciation lab",
            description: "Practice producing Mandarin sounds.",
            example: "˥ · ˧˥ · ˨˩˦ · ˥˩"
        }
    ];

    return `
        <section class="page">
            <div class="page-heading">
                <span class="eyebrow">
                    语音 · Sound training
                </span>

                <h2>Pinyin & Phonetics</h2>

                <p>
                    Develop your Mandarin listening
                    and pronunciation skills.
                </p>
            </div>

            <div><button class="button button-outline" data-go="curriculum">Phonetics lessons</button></div>
            <div class="hero-card">
                <span class="eyebrow">
                    The sound system
                </span>

                <div class="hanzi" lang="zh-Hans">
                    语音与拼音
                </div>

                <p>
                    Learn to hear, distinguish and
                    produce Mandarin sounds.
                </p>
            </div>

            <div class="card-grid">
                ${sections.map(section => `
                    <article class="card phonetics-card">
                        <div class="hanzi" lang="zh-Hans">
                            ${section.hanzi}
                        </div>

                        <h3>${section.title}</h3>

                        <p class="muted">
                            ${section.description}
                        </p>

                        <div class="phonetics-example">
                            ${section.example}
                        </div>

                        <button
                            class="button button-outline"
                            ${section.page
                                ? `data-go="${section.page}"`
                                : "disabled"}
                        >
                            ${section.page
                                ? "Explore →"
                                : "Coming soon"}
                        </button>
                    </article>
                `).join("")}
            </div>
        </section>
    `;
}


function renderMore() {
    return `
        <section class="page">
            <div class="page-heading">
                <span class="eyebrow">
                    更多 · More
                </span>

                <h2>Your workspace</h2>

                <p>
                    Manage your learning experience.
                </p>
            </div>

            <article class="card">
                <h3>Offline and installation</h3>
                <p role="status" data-pwa-status></p>
                <p class="muted">On iPhone, open Mandarin Lab in Safari and choose Share → Add to Home Screen. Offline speech depends on the voices installed on your device.</p>
                <div class="phonetics-actions">
                    <button class="button button-outline" data-pwa-update>Check for update</button>
                    <a class="button button-outline" href="./deployment/DATA-NOTICES.txt">Data and license notices</a>
                </div>
            </article>
            <article class="card">
                <h3>Audio preferences</h3>
                <p>Choose and preview a Mandarin voice, speech rate and pitch.</p>
                <button class="button button-outline" data-go="audio-preferences">Audio preferences</button>
            </article>
            <article class="card">
                <h3>Learning data</h3>
                <p>Export, restore or transfer local learning progress.</p>
                <button class="button button-primary" data-go="backup">Backups</button>
            </article>
            <div class="card-grid">
                <article class="card">
                    <h3>Progress</h3>
                    <p class="muted">
                        Learning activity and retention.
                    </p>
                    <button
                        class="button button-outline"
                        data-go="progress"
                    >
                        View progress
                    </button>
                </article>

                <article class="card">
                    <h3>Learning library</h3>
                    <p class="muted">
                        Manage lessons and content packs.
                    </p>
                    <button
                        class="button button-outline"
                        data-go="library"
                    >
                        Open library
                    </button>
                </article>

                <article class="card">
                    <h3>Settings</h3>
                    <p class="muted">
                        Personalize your learning experience.
                    </p>
                    <button
                        class="button button-outline"
                        disabled
                    >
                        Coming soon
                    </button>
                </article>

                <article class="card">
                    <h3>Backup & export</h3>
                    <p class="muted">
                        Protect your content and progress.
                    </p>
                    <button
                        class="button button-outline"
                        disabled
                    >
                        Coming soon
                    </button>
                </article>
            </div>
        </section>
    `;
}


const pages = {
    today: renderToday,

    vocabulary: null,

    lessons: null,

    phonetics: renderPhonetics,

    initials: renderInitials,
    finals: renderFinals,
    syllables: renderSyllables,
    tones: renderTones,
    listening: renderListening,
    curriculum: renderCurriculumStudy,

    more: renderMore,
    backup: renderBackup,
    "audio-preferences": renderAudioPreferences,
    "study-pace": () => renderStudyPace(paceInputs),

    practice: renderSentencePractice,

    progress: () => renderPlaceholder(
        "Progress",
        "进步",
        "Track your learning and long-term retention."
    ),

    library: () => renderPlaceholder(
        "Library",
        "书库",
        "Import and organize your learning content."
    )
};


/* ========================================
   NAVIGATION
   ======================================== */

async function navigate(page, options = {}) {
    if (restoringData || !Object.hasOwn(pages, page)) {
        return;
    }

    const requestId = ++navigationId;
    tracker.activate();

    unmountVocabulary();
    unmountLessons();
    unmountSyllables();
    unmountPhoneticsPage?.();
    unmountPhoneticsPage = null;
    stopSpeaking();

    currentPage = page;

    navButtons.forEach(button => {
        const activePage =
            ["progress", "library", "backup", "audio-preferences"].includes(page)
                ? "more"
                : page === "study-pace" ? "today"
                : page === "curriculum" ? "lessons"
                : ["initials", "finals", "syllables", "tones", "listening"].includes(page)
                    ? "phonetics"
                    : page;

        const active =
            button.dataset.page === activePage;

        button.classList.toggle("active", active);

        if (active) {
            button.setAttribute("aria-current", "page");
        } else {
            button.removeAttribute("aria-current");
        }
    });

    window.scrollTo(0, 0);

    try {
        if (
            page === "vocabulary" ||
            page === "lessons"
        ) {
            const host = document.createElement("div");

            pageContent.replaceChildren(host);

            if (page === "vocabulary") {
                await mountVocabulary(host);
            } else {
                await mountLessons(host, options);
            }

            if (requestId !== navigationId) {
                return;
            }

        } else {
            if (page === "today" || page === "study-pace") {
                await tracker.checkpoint();
                await refreshStatistics();
            }

            if (requestId !== navigationId) {
                return;
            }

            pageContent.innerHTML = pages[page](options);
            if (page === "today") {
                mountDailyStudy(pageContent, dailyInputs);
            } else if (page === "audio-preferences") {
                unmountPhoneticsPage = mountAudioPreferences(pageContent);
            } else if (page === "study-pace") {
                const mountGoals = () => mountStudyPace(pageContent, async () => {
                    const scroll = window.scrollY;
                    await refreshStatistics();
                    if (requestId !== navigationId) return;
                    const focused = pageContent.querySelector("[data-study-goals]").contains(document.activeElement);
                    pageContent.innerHTML = renderStudyPace(paceInputs);
                    mountGoals();
                    if (focused) pageContent.querySelector("[data-study-goals] button").focus({ preventScroll: true });
                    pageContent.querySelector("[data-goal-status]").textContent = "Study goals saved.";
                    window.scrollTo(0, scroll);
                });
                mountGoals();
            } else if (page === "backup") {
                unmountPhoneticsPage = mountBackup(pageContent, value => {
                    restoringData = value;
                    navButtons.forEach(button => { button.disabled = value; });
                });
            } else if (page === "more") {
                const status = pageContent.querySelector("[data-pwa-status]");
                const update = pageContent.querySelector("[data-pwa-update]");
                unmountPhoneticsPage = subscribePwa(info => {
                    const message = info.state === "waiting"
                        ? "Update ready. Finish your work, close all Mandarin Lab windows and open it again."
                        : info.state === "failed" ? "The download did not finish. Check for an update when connected."
                        : info.ready ? "Core learning tools are ready offline."
                        : info.state === "unavailable" ? "Offline installation is unavailable at this address."
                        : info.state === "active" ? "Some offline files are unavailable. Reconnect to repair the cache."
                        : "Preparing offline files…";
                    status.textContent = `${info.connected ? "" : "Offline · "}${message} · v${info.version}`;
                    update.disabled = !info.connected || info.state === "unavailable";
                });
                update.addEventListener("click", async () => {
                    update.disabled = true;
                    const checked = await checkForAppUpdate();
                    if (!update.isConnected) return;
                    if (!checked) status.textContent = "Could not check for updates. Try again when connected.";
                    update.disabled = !navigator.onLine;
                });
            } else if (page === "curriculum") {
                unmountPhoneticsPage = mountCurriculumStudy(pageContent, options);
            } else if (page === "syllables") {
                mountSyllables(pageContent);
            } else if (page === "tones") {
                unmountPhoneticsPage = mountTones(pageContent);
            } else if (page === "listening") {
                unmountPhoneticsPage = mountListening(pageContent, options);
            } else if (page === "practice") {
                unmountPhoneticsPage = mountSentencePractice(pageContent, options);
            }
        }
        if (requestId === navigationId) tracker.activate(STUDY_ROUTES[page], !document.hidden);

    } catch (error) {
        console.error(error);

        if (requestId === navigationId) {
            pageContent.innerHTML = `
                <section class="page">
                    <div class="card">
                        <h3>Unable to load this page</h3>
                        <p class="muted">
                            Please try again.
                        </p>
                    </div>
                </section>
            `;
        }
    }
}


/* ========================================
   APPLICATION EVENTS
   ======================================== */

navButtons.forEach(button => {
    button.disabled = true;

    button.addEventListener("click", () => {
        navigate(button.dataset.page);
    });
});


pageContent.addEventListener("click", event => {
    if (
        currentPage === "finals" &&
        handleFinalsClick(event, pageContent)
    ) {
        return;
    }

    if (
        currentPage === "initials" &&
        handleInitialsClick(event, pageContent)
    ) {
        return;
    }

    const button = event.target.closest("[data-go]");

    if (button) {
        const { go, component, filterInitial, filterFinal, lesson, mode, origin, review,
            targetPosition, targetTone, targetNeighbor, targetOther } = button.dataset;
        const target = targetPosition === undefined ? undefined : {
            position: Number(targetPosition), tone: Number(targetTone), neighbor: Number(targetNeighbor),
            confusedWith: Number(targetOther)
        };
        navigate(go, { component, initial: filterInitial, final: filterFinal, lesson, mode, origin, review, target });
    }
});


installStudyTracking(tracker, pageContent);
initializeMobileShell();
initialize();
