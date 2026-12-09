/* ========================================
   MANDARIN LAB — LEARNING EVIDENCE
   ======================================== */

import {
    saveRecord,
    getAllRecords
} from "./database.js";


export const EVIDENCE_VERSION = 1;


export const ASSISTANCE_LEVELS = Object.freeze({
    NONE: "none",
    PARTIAL: "partial",
    FULL: "full"
});


export const LEARNING_DOMAINS = Object.freeze({
    VOCABULARY: "vocabulary",
    GRAMMAR: "grammar",
    PHONETICS: "phonetics"
});


/* ========================================
   RECORD EXERCISE ATTEMPT
   ======================================== */

export async function recordAttempt({
    id = null,
    sessionId,
    exerciseId,
    exerciseType,
    itemId,
    domain,
    skill,
    lessonId = null,
    stageId = null,
    attemptNumber,
    correct,
    assistance = ASSISTANCE_LEVELS.NONE,
    responseTimeMs = null,
    submittedAnswer = null,
    expectedAnswer = null,
    metadata = {}
}) {
    const requiredStrings = {
        sessionId,
        exerciseId,
        exerciseType,
        itemId,
        domain,
        skill
    };

    for (const [name, value] of
        Object.entries(requiredStrings)) {

        if (
            typeof value !== "string" ||
            !value.trim()
        ) {
            throw new Error(
                `Invalid evidence field: ${name}`
            );
        }
    }

    if (
        !Object.values(LEARNING_DOMAINS)
            .includes(domain)
    ) {
        throw new Error(
            "Invalid learning domain."
        );
    }

    if (
        !Number.isInteger(attemptNumber) ||
        attemptNumber < 1
    ) {
        throw new Error(
            "Invalid attempt number."
        );
    }

    if (typeof correct !== "boolean") {
        throw new Error(
            "Correctness must be a boolean."
        );
    }

    if (
        !Object.values(ASSISTANCE_LEVELS)
            .includes(assistance)
    ) {
        throw new Error(
            "Invalid assistance level."
        );
    }

    if (
        responseTimeMs !== null &&
        (
            !Number.isFinite(responseTimeMs) ||
            responseTimeMs < 0
        )
    ) {
        throw new Error(
            "Invalid response time."
        );
    }

    const record = {
        id: id ?? crypto.randomUUID(),

        schemaVersion: EVIDENCE_VERSION,

        sessionId,
        exerciseId,
        exerciseType,
        itemId,
        domain,
        skill,

        lessonId,
        stageId,

        attemptNumber,
        firstAttempt: attemptNumber === 1,

        correct,
        assistance,

        unassistedFirstAttemptSuccess:
            correct &&
            attemptNumber === 1 &&
            assistance === ASSISTANCE_LEVELS.NONE,

        responseTimeMs,

        submittedAnswer,
        expectedAnswer,

        metadata,

        recordedAt: new Date().toISOString()
    };

    await saveRecord("attempts", record);

    return record;
}


/* ========================================
   RETRIEVE LEARNING EVIDENCE
   ======================================== */

export async function getAttempts({
    sessionId = null,
    exerciseId = null,
    itemId = null,
    domain = null,
    skill = null,
    lessonId = null,
    stageId = null
} = {}) {
    const records = await getAllRecords(
        "attempts"
    );

    const filters = {
        sessionId,
        exerciseId,
        itemId,
        domain,
        skill,
        lessonId,
        stageId
    };

    return records
        .filter(record =>
            Object.entries(filters).every(
                ([key, value]) =>
                    value === null ||
                    record[key] === value
            )
        )
        .sort((a, b) =>
            a.recordedAt.localeCompare(
                b.recordedAt
            )
        );
}
