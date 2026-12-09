/* ========================================
   MANDARIN LAB — REVIEW ENGINE
   ======================================== */

import {
    openDatabase,
    getRecord,
    getAllRecords
} from "./database.js";

import {
    scheduleReview,
    SCHEDULER_VERSION
} from "./scheduler.js";


export const REVIEW_RATINGS = Object.freeze({
    AGAIN: 1,
    HARD: 2,
    GOOD: 3,
    EASY: 4
});


export const REVIEW_SKILLS = Object.freeze({
    RECOGNITION: "recognition",
    READING: "reading",
    PRODUCTION: "production",
    LISTENING: "listening",
    SPEAKING: "speaking",
    WRITING: "writing"
});


/* ========================================
   LEARNING STATE
   ======================================== */

function progressId(vocabularyId, skill) {
    return `vocabulary:${vocabularyId}:${skill}`;
}


function createLearningState(vocabularyId, skill) {
    return {
        id: progressId(vocabularyId, skill),
        itemType: "vocabulary",
        itemId: vocabularyId,
        skill: skill,

        state: "new",

        reviewCount: 0,
        lapseCount: 0,

        lastRating: null,
        lastReviewedAt: null,
        nextReviewAt: null,

        stability: null,
        difficulty: null,

        scheduler: null,
        fsrsCard: null,

        createdAt: new Date().toISOString()
    };
}


export async function getLearningState(
    vocabularyId,
    skill
) {
    const existing = await getRecord(
        "progress",
        progressId(vocabularyId, skill)
    );

    return existing || createLearningState(
        vocabularyId,
        skill
    );
}


/* ========================================
   RECORD A REVIEW
   ======================================== */

export async function recordReview({
    vocabularyId,
    skill,
    rating,
    responseTimeMs = null
}) {
    if (!vocabularyId) {
        throw new Error("Missing vocabulary ID.");
    }

    if (!Object.values(REVIEW_SKILLS).includes(skill)) {
        throw new Error("Invalid review skill.");
    }

    if (!Object.values(REVIEW_RATINGS).includes(rating)) {
        throw new Error("Invalid review rating.");
    }

    if (
        responseTimeMs !== null &&
        (
            !Number.isFinite(responseTimeMs) ||
            responseTimeMs < 0
        )
    ) {
        throw new Error("Invalid response time.");
    }

    const word = await getRecord(
        "vocabulary",
        vocabularyId
    );

    if (!word) {
        throw new Error("Vocabulary item not found.");
    }

    const database = await openDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(
            ["progress", "reviews"],
            "readwrite"
        );

        const progressStore = transaction.objectStore(
            "progress"
        );

        const reviewStore = transaction.objectStore(
            "reviews"
        );

        let result;

        const request = progressStore.get(
            progressId(vocabularyId, skill)
        );

        request.onsuccess = () => {
            try {
                const previous = request.result ||
                    createLearningState(vocabularyId, skill);

                const now = new Date().toISOString();

                if (
                    previous.reviewCount > 0 &&
                    !previous.fsrsCard
                ) {
                    throw new Error(
                        "Existing progress requires FSRS migration."
                    );
                }

                if (
                    previous.fsrsCard &&
                    previous.scheduler !== SCHEDULER_VERSION
                ) {
                    throw new Error(
                        "Incompatible scheduler version."
                    );
                }

                const scheduled = scheduleReview(
                    previous.fsrsCard ?? null,
                    rating,
                    now
                );

                const updated = {
                    ...previous,
                    ...scheduled,

                    reviewCount: previous.reviewCount + 1,

                    lastRating: rating,
                    lastReviewedAt: now
                };

                const review = {
                    id: crypto.randomUUID(),

                    itemType: "vocabulary",
                    itemId: vocabularyId,
                    skill: skill,

                    rating: rating,
                    reviewedAt: now,
                    responseTimeMs: responseTimeMs,

                    previousState: previous.state,
                    previousReviewCount: previous.reviewCount,

                    nextReviewAt: scheduled.nextReviewAt,
                    scheduler: SCHEDULER_VERSION
                };

                progressStore.put(updated);
                reviewStore.add(review);

                result = {
                    progress: updated,
                    review: review
                };

            } catch (error) {
                reject(error);
                transaction.abort();
            }
        };

        transaction.oncomplete = () => {
            resolve(result);
        };

        transaction.onerror = () => {
            reject(transaction.error);
        };

        transaction.onabort = () => {
            reject(
                transaction.error ||
                new Error("Review transaction aborted.")
            );
        };
    });
}


/* ========================================
   REVIEW HISTORY
   ======================================== */

export async function getReviewHistory(
    vocabularyId = null,
    skill = null
) {
    const reviews = await getAllRecords("reviews");

    return reviews
        .filter(review => {
            return (
                (!vocabularyId ||
                    review.itemId === vocabularyId) &&
                (!skill ||
                    review.skill === skill)
            );
        })
        .sort((a, b) =>
            a.reviewedAt.localeCompare(b.reviewedAt)
        );
}


/* ========================================
   LEARNING STATISTICS
   ======================================== */

export async function getReviewStatistics() {
    const reviews = await getReviewHistory();

    const ratings = {
        again: 0,
        hard: 0,
        good: 0,
        easy: 0
    };

    const studiedWords = new Set();

    for (const review of reviews) {
        studiedWords.add(review.itemId);

        switch (review.rating) {
            case REVIEW_RATINGS.AGAIN:
                ratings.again++;
                break;

            case REVIEW_RATINGS.HARD:
                ratings.hard++;
                break;

            case REVIEW_RATINGS.GOOD:
                ratings.good++;
                break;

            case REVIEW_RATINGS.EASY:
                ratings.easy++;
                break;
        }
    }

    return {
        totalReviews: reviews.length,
        uniqueWordsStudied: studiedWords.size,
        ratings: ratings
    };
}
