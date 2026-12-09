/* ========================================
   MANDARIN LAB — LESSON ENGINE
   ======================================== */

import {
    getRecord,
    getAllRecords,
    saveRecord
} from "./database.js";

import {
    buildInstructionalPlan
} from "./instruction.js";


/* ========================================
   CONTENT RESOLUTION
   ======================================== */

async function resolveRecords(store, ids) {
    const records = await Promise.all(
        ids.map(id => getRecord(store, id))
    );

    records.forEach((record, index) => {
        if (!record) {
            throw new Error(
                `Missing ${store} record: ${ids[index]}`
            );
        }
    });

    return records;
}


export async function getLessons() {
    const lessons = await getAllRecords("lessons");

    return lessons.sort((a, b) =>
        a.order - b.order ||
        a.id.localeCompare(b.id)
    );
}


export async function getLessonContent(lessonId) {
    const lesson = await getRecord(
        "lessons",
        lessonId
    );

    if (!lesson) {
        throw new Error(
            `Lesson not found: ${lessonId}`
        );
    }

    const [vocabulary, grammar, sentences] =
        await Promise.all([
            resolveRecords(
                "vocabulary",
                lesson.vocabularyIds
            ),

            resolveRecords(
                "grammar",
                lesson.grammarIds
            ),

            resolveRecords(
                "sentences",
                lesson.sentenceIds
            )
        ]);

    return {
        lesson,
        vocabulary,
        grammar,
        sentences
    };
}


export async function getLessonPlan(lessonId) {
    const content = await getLessonContent(
        lessonId
    );

    return {
        ...content,
        stages: buildInstructionalPlan(content)
    };
}


/* ========================================
   LESSON PROGRESS
   ======================================== */

export const LESSON_STATES = Object.freeze({
    NOT_STARTED: "not-started",
    IN_PROGRESS: "in-progress",
    COMPLETED: "completed"
});


function lessonProgressId(lessonId) {
    return `lesson:${lessonId}`;
}


export async function getLessonProgress(lessonId) {
    const existing = await getRecord(
        "progress",
        lessonProgressId(lessonId)
    );

    return existing ?? {
        id: lessonProgressId(lessonId),
        itemType: "lesson",
        itemId: lessonId,

        state: LESSON_STATES.NOT_STARTED,

        currentStage: null,
        completedStages: [],

        startedAt: null,
        updatedAt: null,
        completedAt: null
    };
}


/* ========================================
   LESSON INITIATION
   ======================================== */

export async function startLesson(lessonId) {
    const { getCurriculum } =
        await import("./curriculum.js");

    const curriculum = await getCurriculum();

    const entry = curriculum.find(item =>
        item.lesson.id === lessonId
    );

    if (!entry) {
        throw new Error(
            `Lesson not found: ${lessonId}`
        );
    }

    if (!entry.available) {
        throw new Error(
            "Unmet lesson prerequisites: " +
            entry.unmetPrerequisites.join(", ")
        );
    }

    const plan = await getLessonPlan(lessonId);

    const progress = await getLessonProgress(
        lessonId
    );

    if (
        progress.state !== LESSON_STATES.NOT_STARTED
    ) {
        return progress;
    }

    const now = new Date().toISOString();

    const updated = {
        ...progress,

        state: LESSON_STATES.IN_PROGRESS,
        currentStage: plan.stages[0].id,

        startedAt: now,
        updatedAt: now
    };

    await saveRecord("progress", updated);

    return updated;
}


/* ========================================
   STAGE PROGRESSION
   ======================================== */

export async function completeLessonStage(
    lessonId,
    stageId
) {
    const [plan, progress] = await Promise.all([
        getLessonPlan(lessonId),
        getLessonProgress(lessonId)
    ]);

    if (
        progress.state !== LESSON_STATES.IN_PROGRESS
    ) {
        throw new Error(
            "Lesson is not in progress."
        );
    }

    const stageIndex = plan.stages.findIndex(
        stage => stage.id === stageId
    );

    if (stageIndex === -1) {
        throw new Error(
            `Unknown instructional stage: ${stageId}`
        );
    }

    if (progress.currentStage !== stageId) {
        throw new Error(
            "Cannot complete stages out of order."
        );
    }

    const completedStages = [
        ...new Set([
            ...progress.completedStages,
            stageId
        ])
    ];

    const nextStage =
        plan.stages[stageIndex + 1] ?? null;

    const now = new Date().toISOString();

    const updated = {
        ...progress,

        completedStages,
        currentStage: nextStage?.id ?? null,
        updatedAt: now
    };

    if (!nextStage) {
        const missingRequiredStages =
            plan.stages.filter(stage =>
                stage.required !== false &&
                !completedStages.includes(stage.id)
            );

        if (missingRequiredStages.length) {
            throw new Error(
                "Required instructional stages remain."
            );
        }

        updated.state = LESSON_STATES.COMPLETED;
        updated.completedAt = now;
    }

    await saveRecord("progress", updated);

    return updated;
}


/* ========================================
   LESSON SESSION
   ======================================== */

export async function getLessonSession(lessonId) {
    const [plan, progress] = await Promise.all([
        getLessonPlan(lessonId),
        getLessonProgress(lessonId)
    ]);

    const currentStageIndex = plan.stages.findIndex(
        stage => stage.id === progress.currentStage
    );

    const completedCount = plan.stages.filter(
        stage => progress.completedStages.includes(
            stage.id
        )
    ).length;

    return {
        ...plan,
        progress,

        currentStageIndex,

        currentStage:
            plan.stages[currentStageIndex] ?? null,

        completedCount,
        totalStages: plan.stages.length,

        completionFraction:
            completedCount / plan.stages.length
    };
}


/* ========================================
   CURRICULUM PROGRESS
   ======================================== */

export async function getCurriculumProgress() {
    const [lessons, records] = await Promise.all([
        getLessons(),
        getAllRecords("progress")
    ]);

    const states = new Map(
        records
            .filter(record =>
                record.itemType === "lesson"
            )
            .map(record => [
                record.itemId,
                record
            ])
    );

    return lessons.map(lesson => ({
        lesson,

        progress: states.get(lesson.id) ?? null,

        state: states.get(lesson.id)?.state ??
            LESSON_STATES.NOT_STARTED
    }));
}


/* ========================================
   LESSON REPLAY
   ======================================== */

function buildReplaySession(plan, progress) {
    const currentStageIndex = plan.stages.findIndex(
        stage => stage.id === progress.currentStage
    );

    const completedCount = plan.stages.filter(
        stage => progress.completedStages.includes(
            stage.id
        )
    ).length;

    return {
        ...plan,

        mode: "replay",
        progress,

        currentStageIndex,

        currentStage:
            plan.stages[currentStageIndex] ?? null,

        completedCount,
        totalStages: plan.stages.length,

        completionFraction:
            completedCount / plan.stages.length
    };
}


export async function startLessonReplay(lessonId) {
    const [plan, originalProgress] =
        await Promise.all([
            getLessonPlan(lessonId),
            getLessonProgress(lessonId)
        ]);

    if (
        originalProgress.state !==
            LESSON_STATES.COMPLETED
    ) {
        throw new Error(
            "Complete this lesson before replaying it."
        );
    }

    const now = new Date().toISOString();

    const replayProgress = {
        id: `replay:${crypto.randomUUID()}`,
        itemType: "lesson-replay",
        itemId: lessonId,

        state: LESSON_STATES.IN_PROGRESS,

        currentStage: plan.stages[0].id,
        completedStages: [],

        startedAt: now,
        updatedAt: now,
        completedAt: null
    };

    return buildReplaySession(
        plan,
        replayProgress
    );
}


export function completeReplayStage(
    session,
    stageId
) {
    if (session.mode !== "replay") {
        throw new Error(
            "Invalid replay session."
        );
    }

    const { progress, stages } = session;

    if (
        progress.state !==
            LESSON_STATES.IN_PROGRESS
    ) {
        throw new Error(
            "Replay is not in progress."
        );
    }

    if (progress.currentStage !== stageId) {
        throw new Error(
            "Cannot complete stages out of order."
        );
    }

    const stageIndex = stages.findIndex(
        stage => stage.id === stageId
    );

    if (stageIndex === -1) {
        throw new Error(
            `Unknown replay stage: ${stageId}`
        );
    }

    const nextStage =
        stages[stageIndex + 1] ?? null;

    const now = new Date().toISOString();

    const updated = {
        ...progress,

        completedStages: [
            ...new Set([
                ...progress.completedStages,
                stageId
            ])
        ],

        currentStage: nextStage?.id ?? null,
        updatedAt: now
    };

    if (!nextStage) {
        updated.state = LESSON_STATES.COMPLETED;
        updated.completedAt = now;
    }

    return buildReplaySession(
        session,
        updated
    );
}
