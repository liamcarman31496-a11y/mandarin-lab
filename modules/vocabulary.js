/* ========================================
   MANDARIN LAB — VOCABULARY
   ======================================== */

import { getAllRecords } from "./database.js";
import {
    speakMandarin,
    stopSpeaking
} from "./audio.js";

import { getReviewQueue } from "./reviewQueue.js";
import { previewRatings } from "./scheduler.js";
import {
    recordReview,
    REVIEW_RATINGS,
    REVIEW_SKILLS
} from "./review.js";

let words = [];
let mode = "browse";
let searchQuery = "";
let session = [];
let cardIndex = 0;
let revealed = false;
let container = null;
let cardStartedAt = 0;
let responseTimeMs = null;
let savingReview = false;
let completedWords = new Set();
let sessionRatings = [0, 0, 0, 0, 0];
let sessionWordCount = 0;
let queueInfo = null;
let cardStates = new Map();
let ratingPreviews = [];
let startingSession = false;
let mountVersion = 0;


/* ========================================
   UTILITIES
   ======================================== */

function escapeHTML(value) {
    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]
    );
}


function normalizeSearch(value) {
    return String(value)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
}


function getFilteredWords() {
    const query = normalizeSearch(searchQuery);

    if (!query) {
        return words;
    }

    return words.filter(word => {
        const searchable = [
            word.hanzi,
            word.pinyin,
            word.partOfSpeech,
            ...word.meanings,
            ...word.tags
        ].join(" ");

        return normalizeSearch(searchable).includes(query);
    });
}


function formatInterval(due, now) {
    const minutes = Math.max(
        1,
        Math.round((new Date(due) - now) / 60000)
    );

    if (minutes < 60) {
        return `${minutes} min`;
    }

    if (minutes < 1440) {
        return `${Math.round(minutes / 60)} hr`;
    }

    const days = Math.round(minutes / 1440);

    return `${days} ${days === 1 ? "day" : "days"}`;
}


function getRatingInterval(rating) {
    return ratingPreviews.find(
        preview => preview.rating === rating
    )?.interval ?? "";
}


/* ========================================
   AUDIO BUTTON
   ======================================== */

function audioButton(text) {
    return `
        <button
            class="audio-button"
            data-speak="${escapeHTML(text)}"
            aria-label="Play pronunciation"
            title="Play pronunciation"
        >
            <svg width="20" height="20"
                 viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="1.7"
                 stroke-linecap="round"
                 stroke-linejoin="round"
                 aria-hidden="true">
                <path d="M11 5L6 9H3V15H6L11 19Z"/>
                <path d="M15 9A4 4 0 0 1 15 15"/>
                <path d="M18 5A9 9 0 0 1 18 19"/>
            </svg>
        </button>
    `;
}


/* ========================================
   VOCABULARY BROWSER
   ======================================== */

function renderWordList() {
    const filtered = getFilteredWords();

    if (!filtered.length) {
        return `
            <div class="card">
                <p class="muted">No matching vocabulary.</p>
            </div>
        `;
    }

    return filtered.map(word => `
        <article class="vocabulary-row">
            <div class="vocabulary-character hanzi"
                 lang="zh-Hans">
                ${escapeHTML(word.hanzi)}
            </div>

            <div class="vocabulary-details">
                <div class="pinyin">
                    ${escapeHTML(word.pinyin)}
                </div>

                <div class="translation">
                    ${escapeHTML(word.meanings.join("; "))}
                </div>

                <span class="word-type">
                    ${escapeHTML(word.partOfSpeech)}
                </span>
            </div>

            ${audioButton(word.hanzi)}
        </article>
    `).join("");
}


function renderBrowse() {
    return `
        <section class="page">
            <div class="page-heading">
                <span class="eyebrow">
                    词汇 · Vocabulary
                </span>

                <h2>Your vocabulary</h2>

                <p>
                    ${words.length} words in your library.
                </p>
            </div>

            <div class="card">
                <h3>Scheduled study</h3>

                <p>
                    ${queueInfo?.counts.due ?? 0} due ·
                    ${Math.max(
                        0,
                        (queueInfo?.queue.length ?? 0) -
                        (queueInfo?.counts.due ?? 0)
                    )} new
                </p>

                <p class="muted">
                    ${queueInfo?.dailyNew.introduced ?? 0} /
                    ${queueInfo?.dailyNew.limit ?? 10}
                    new words introduced today.
                </p>

                ${queueInfo?.nextDueAt ? `
                    <p class="muted">
                        Next scheduled review:
                        ${escapeHTML(new Date(
                            queueInfo.nextDueAt
                        ).toLocaleString())}
                    </p>
                ` : ""}
            </div>

            <div class="vocabulary-toolbar">
                <input
                    type="search"
                    id="vocabulary-search"
                    class="search-input"
                    placeholder="Search Hanzi, pinyin or meaning"
                    aria-label="Search vocabulary"
                    value="${escapeHTML(searchQuery)}"
                >

                <button
                    class="button button-primary"
                    data-vocab-action="start"
                    ${queueInfo?.queue.length ? "" : "disabled"}
                >
                    Start scheduled study
                </button>
            </div>

            <div id="vocabulary-list"
                 class="vocabulary-list">
                ${renderWordList()}
            </div>
        </section>
    `;
}


/* ========================================
   FLASHCARD SESSION
   ======================================== */

async function startSession() {
    if (startingSession || savingReview || !container) {
        return;
    }

    const activeContainer = container;
    startingSession = true;

    try {
        const result = await getReviewQueue();

        if (
            container !== activeContainer ||
            !activeContainer.isConnected
        ) {
            return;
        }

        queueInfo = result;

        session = result.queue.map(card => card.word);

        cardStates = new Map(
            result.queue.map(card => [
                card.word.id,
                card.progress?.fsrsCard ?? null
            ])
        );

        if (!session.length) {
            mode = "browse";
            render();
            return;
        }

        cardIndex = 0;
        revealed = false;
        completedWords = new Set();
        sessionRatings = [0, 0, 0, 0, 0];
        sessionWordCount = session.length;
        cardStartedAt = performance.now();
        responseTimeMs = null;
        ratingPreviews = [];
        mode = "study";

        render();

    } catch (error) {
        console.error(error);
        alert("Unable to load scheduled reviews.");

    } finally {
        startingSession = false;
    }
}


function renderExamples(word) {
    return word.examples.map(example => `
        <div class="example-sentence">
            <div class="chinese" lang="zh-Hans">
                ${escapeHTML(example.hanzi)}
            </div>

            <div class="pinyin">
                ${escapeHTML(example.pinyin)}
            </div>

            <p class="translation">
                ${escapeHTML(example.translation)}
            </p>

            ${audioButton(example.hanzi)}
        </div>
    `).join("");
}


function renderStudy() {
    const word = session[cardIndex];

    if (!word) {
        return renderComplete();
    }

    const progress = (
        completedWords.size / sessionWordCount
    ) * 100;

    return `
        <section class="page">
            <div class="page-heading">
                <span class="eyebrow">
                    Vocabulary training
                </span>

                <h2>Flashcards</h2>
            </div>

            <div class="study-header">
                <button
                    class="button button-outline"
                    data-vocab-action="browse"
                >
                    Exit
                </button>

                <span class="muted">
                    ${completedWords.size} / ${sessionWordCount} completed
                </span>
            </div>

            <div class="progress-track">
                <div class="progress-fill"
                     style="width: ${progress}%">
                </div>
            </div>

            <div class="flashcard">
                <div class="hanzi" lang="zh-Hans">
                    ${escapeHTML(word.hanzi)}
                </div>

                ${revealed ? `
                    <div class="pinyin">
                        ${escapeHTML(word.pinyin)}
                    </div>

                    ${audioButton(word.hanzi)}

                    <div class="translation">
                        ${escapeHTML(word.meanings.join("; "))}
                    </div>

                    <span class="word-type">
                        ${escapeHTML(word.partOfSpeech)}
                    </span>

                    ${renderExamples(word)}
                ` : `
                    <p class="muted">
                        Recall the meaning of this word.
                    </p>
                `}
            </div>

            ${revealed ? `
                <div class="rating-section">
                    <p class="muted">
                        How well did you recall the meaning?
                    </p>

                    <div class="review-actions">
                        ${[
                            [1, "Again", "Forgot", "again"],
                            [2, "Hard", "Struggled", "hard"],
                            [3, "Good", "Recalled", "good"],
                            [4, "Easy", "Immediate", "easy"]
                        ].map(([rating, label, detail, style]) => `
                            <button
                                class="button rating-button rating-${style}"
                                data-vocab-action="rate"
                                data-rating="${rating}"
                            >
                                <strong>${label}</strong>
                                <small>${detail}</small>
                                <small>
                                    ${getRatingInterval(rating)}
                                </small>
                            </button>
                        `).join("")}
                    </div>
                </div>
            ` : `
                <button
                    class="button button-primary button-full"
                    data-vocab-action="reveal"
                >
                    Reveal answer
                </button>
            `}
        </section>
    `;
}


function renderComplete() {
    return `
        <section class="page">
            <div class="page-heading">
                <span class="eyebrow">
                    Session complete
                </span>

                <h2>Well done!</h2>
            </div>

            <div class="flashcard">
                <div class="hanzi" lang="zh-Hans">
                    加油
                </div>

                <h3>
                    ${completedWords.size} cards reviewed
                </h3>

                <p class="muted">
                    ${sessionRatings.reduce((a, b) => a + b, 0)}
                review attempts recorded.
                </p>
            </div>

            <button
                class="button button-primary"
                data-vocab-action="start"
            >
                Check for more reviews
            </button>

            <button
                class="button button-outline"
                data-vocab-action="browse"
            >
                Return to vocabulary
            </button>
        </section>
    `;
}


/* ========================================
   RENDERING AND INTERACTION
   ======================================== */

function render() {
    if (!container) {
        return;
    }

    container.innerHTML = mode === "browse"
        ? renderBrowse()
        : renderStudy();
}


function handleInput(event) {
    if (event.target.id !== "vocabulary-search") {
        return;
    }

    searchQuery = event.target.value;

    const list = container.querySelector(
        "#vocabulary-list"
    );

    if (list) {
        list.innerHTML = renderWordList();
    }

}


async function rateCurrentCard(rating) {
    if (savingReview || !revealed || mode !== "study") {
        return;
    }

    if (!Object.values(REVIEW_RATINGS).includes(rating)) {
        return;
    }

    const word = session[cardIndex];

    if (!word || !container) {
        return;
    }

    const activeContainer = container;

    savingReview = true;

    const buttons = activeContainer.querySelectorAll(
        "[data-vocab-action]"
    );

    buttons.forEach(button => {
        button.disabled = true;
    });

    try {
        const latestQueue = await getReviewQueue();

        if (
            container !== activeContainer ||
            !activeContainer.isConnected
        ) {
            return;
        }

        if (!latestQueue.queue.some(
            card => card.word.id === word.id
        )) {
            queueInfo = latestQueue;
            mode = "browse";
            render();

            alert(
                "The review queue has changed. " +
                "Please start a fresh session."
            );

            return;
        }

        await recordReview({
            vocabularyId: word.id,
            skill: REVIEW_SKILLS.RECOGNITION,
            rating: rating,
            responseTimeMs: responseTimeMs
        });

        if (
            container !== activeContainer ||
            !activeContainer.isConnected
        ) {
            return;
        }

        sessionRatings[rating]++;

        completedWords.add(word.id);
        stopSpeaking();
        ratingPreviews = [];

        cardIndex++;
        revealed = false;
        responseTimeMs = null;
        cardStartedAt = performance.now();

        render();

    } catch (error) {
        console.error(error);
        alert("Unable to save review. Please try again.");

        buttons.forEach(button => {
            button.disabled = false;
        });

    } finally {
        savingReview = false;
    }
}


async function handleClick(event) {
    const audio = event.target.closest("[data-speak]");

    if (audio) {
        try {
            await speakMandarin(audio.dataset.speak);
        } catch (error) {
            console.error(error);
            alert("Audio playback unavailable.");
        }

        return;
    }

    const button = event.target.closest(
        "[data-vocab-action]"
    );

    if (!button) {
        return;
    }

    switch (button.dataset.vocabAction) {
        case "start":
            await startSession();
            break;

        case "browse": {
            const activeContainer = container;
            stopSpeaking();

            try {
                const result = await getReviewQueue();

                if (
                    container !== activeContainer ||
                    !activeContainer.isConnected
                ) {
                    return;
                }

                queueInfo = result;
                mode = "browse";
                render();

            } catch (error) {
                console.error(error);
                alert("Unable to refresh review queue.");
            }

            break;
        }

        case "reveal": {
            if (revealed || mode !== "study") {
                return;
            }

            const word = session[cardIndex];

            if (!word) {
                return;
            }

            responseTimeMs = Math.round(
                performance.now() - cardStartedAt
            );

            const now = new Date();

            try {
                ratingPreviews = previewRatings(
                    cardStates.get(word.id) ?? null,
                    now
                ).map(preview => ({
                    ...preview,
                    interval: formatInterval(
                        preview.nextReviewAt,
                        now
                    )
                }));

                revealed = true;
                render();

            } catch (error) {
                console.error(error);
                alert("Unable to calculate review intervals.");
            }

            break;
        }

        case "rate":
            await rateCurrentCard(
                Number(button.dataset.rating)
            );
            break;
    }
}


/* ========================================
   PUBLIC MODULE INTERFACE
   ======================================== */

export async function mountVocabulary(element) {
    unmountVocabulary();

    const version = mountVersion;

    const [loadedWords, loadedQueue] = await Promise.all([
        getAllRecords("vocabulary"),
        getReviewQueue()
    ]);

    if (
        version !== mountVersion ||
        !element.isConnected
    ) {
        return;
    }

    words = loadedWords;
    queueInfo = loadedQueue;

    container = element;
    mode = "browse";
    searchQuery = "";

    container.addEventListener("click", handleClick);
    container.addEventListener("input", handleInput);

    render();
}


export function unmountVocabulary() {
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
    }

    container = null;
}
