/* ========================================
   MANDARIN LAB — REVIEW QUEUE
   ======================================== */

import {
    getAllRecords
} from "./database.js";

import {
    REVIEW_SKILLS
} from "./review.js";


export async function getReviewQueue({
    skill = REVIEW_SKILLS.RECOGNITION,
    newLimit = 10,
    now = new Date()
} = {}) {
    if (!Object.values(REVIEW_SKILLS).includes(skill)) {
        throw new Error("Invalid review skill.");
    }

    if (!Number.isInteger(newLimit) || newLimit < 0) {
        throw new Error("Invalid new card limit.");
    }

    const [words, progress, reviews] = await Promise.all([
        getAllRecords("vocabulary"),
        getAllRecords("progress"),
        getAllRecords("reviews")
    ]);

    const dayStart = new Date(now);
    dayStart.setHours(0, 0, 0, 0);

    const introducedToday = new Set(
        reviews
            .filter(review =>
                review.itemType === "vocabulary" &&
                review.skill === skill &&
                review.previousReviewCount === 0 &&
                new Date(review.reviewedAt) >= dayStart &&
                new Date(review.reviewedAt) <= now
            )
            .map(review => review.itemId)
    ).size;

    const remainingNew = Math.max(
        0,
        newLimit - introducedToday
    );

    const states = new Map(
        progress
            .filter(record =>
                record.itemType === "vocabulary" &&
                record.skill === skill
            )
            .map(record => [record.itemId, record])
    );

    const due = [];
    const newCards = [];
    const scheduled = [];

    for (const word of words) {
        const state = states.get(word.id);

        const card = {
            word,
            progress: state ?? null
        };

        if (!state || state.reviewCount === 0) {
            newCards.push(card);
        } else if (!state.nextReviewAt) {
            throw new Error(
                `Missing review date: ${word.id}`
            );
        } else if (
            new Date(state.nextReviewAt) <= now
        ) {
            due.push(card);
        } else {
            scheduled.push(card);
        }
    }

    due.sort((a, b) =>
        a.progress.nextReviewAt.localeCompare(
            b.progress.nextReviewAt
        )
    );

    scheduled.sort((a, b) =>
        a.progress.nextReviewAt.localeCompare(
            b.progress.nextReviewAt
        )
    );

    return {
        due,
        newCards,
        scheduled,

        queue: [
            ...due,
            ...newCards.slice(0, remainingNew)
        ],

        counts: {
            due: due.length,
            new: newCards.length,
            scheduled: scheduled.length,
            total: words.length
        },

        dailyNew: {
            limit: newLimit,
            introduced: introducedToday,
            remaining: remainingNew
        },

        nextDueAt:
            scheduled[0]?.progress.nextReviewAt ?? null
    };
}
