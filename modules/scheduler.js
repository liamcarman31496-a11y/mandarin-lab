import {
    fsrs,
    createEmptyCard,
    generatorParameters,
    Rating,
    State
} from "../vendor/fsrs.js";

export const SCHEDULER_VERSION = "ts-fsrs@6.0.1";

export const DESIRED_RETENTION = 0.90;

const scheduler = fsrs(generatorParameters({
    request_retention: DESIRED_RETENTION,
    enable_fuzz: false,
    enable_short_term: true
}));

const stateNames = {
    [State.New]: "new",
    [State.Learning]: "learning",
    [State.Review]: "review",
    [State.Relearning]: "relearning"
};

function restoreCard(savedCard) {
    return {
        ...savedCard,
        due: new Date(savedCard.due),
        last_review: savedCard.last_review
            ? new Date(savedCard.last_review)
            : undefined
    };
}

function serializeCard(card) {
    return {
        ...card,
        due: new Date(card.due).toISOString(),
        last_review: card.last_review
            ? new Date(card.last_review).toISOString()
            : null
    };
}

export function scheduleReview(
    savedCard,
    rating,
    reviewedAt = new Date()
) {
    const now = new Date(reviewedAt);

    if (!Number.isFinite(now.getTime())) {
        throw new Error("Invalid review date.");
    }

    if (![Rating.Again, Rating.Hard,
          Rating.Good, Rating.Easy].includes(rating)) {
        throw new Error("Invalid FSRS rating.");
    }

    const card = savedCard
        ? restoreCard(savedCard)
        : createEmptyCard(now);

    if (card.last_review && now < card.last_review) {
        throw new Error("Review predates previous review.");
    }

    const result = scheduler.repeat(card, now)[rating];
    const updated = result.card;

    return {
        scheduler: SCHEDULER_VERSION,
        fsrsCard: serializeCard(updated),
        state: stateNames[updated.state],
        stability: updated.stability,
        difficulty: updated.difficulty,
        nextReviewAt: new Date(updated.due).toISOString(),
        lapseCount: updated.lapses
    };
}

export function previewRatings(
    savedCard,
    reviewedAt = new Date()
) {
    return [
        Rating.Again,
        Rating.Hard,
        Rating.Good,
        Rating.Easy
    ].map(rating => ({
        rating,
        ...scheduleReview(savedCard, rating, reviewedAt)
    }));
}
