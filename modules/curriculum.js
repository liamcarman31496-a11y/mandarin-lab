/* ========================================
   MANDARIN LAB — CURRICULUM ENGINE
   ======================================== */

import {
    getCurriculumProgress,
    LESSON_STATES
} from "./lessons.js";


/* ========================================
   DEPENDENCY VALIDATION
   ======================================== */

export function validateCurriculum(lessons) {
    const byId = new Map();

    for (const lesson of lessons) {
        if (byId.has(lesson.id)) {
            throw new Error(
                `Duplicate lesson ID: ${lesson.id}`
            );
        }

        byId.set(lesson.id, lesson);
    }

    const visiting = new Set();
    const visited = new Set();
    const ordered = [];

    function visit(id, path = []) {
        if (visiting.has(id)) {
            throw new Error(
                "Circular lesson dependency: " +
                [...path, id].join(" -> ")
            );
        }

        if (visited.has(id)) {
            return;
        }

        const lesson = byId.get(id);

        if (!lesson) {
            throw new Error(
                `Missing prerequisite lesson: ${id}`
            );
        }

        visiting.add(id);

        const prerequisites =
            lesson.prerequisiteLessonIds ?? [];

        if (
            !Array.isArray(prerequisites) ||
            prerequisites.some(value =>
                typeof value !== "string" ||
                !value.trim()
            )
        ) {
            throw new Error(
                `Invalid prerequisites for ${id}`
            );
        }

        for (const prerequisiteId of prerequisites) {
            visit(
                prerequisiteId,
                [...path, id]
            );
        }

        visiting.delete(id);
        visited.add(id);
        ordered.push(id);
    }

    for (const lesson of lessons) {
        visit(lesson.id);
    }

    return ordered;
}


/* ========================================
   LESSON AVAILABILITY
   ======================================== */

export async function getCurriculum() {
    const records = await getCurriculumProgress();

    const lessons = records.map(
        record => record.lesson
    );

    const orderedIds = validateCurriculum(lessons);

    const byId = new Map(
        records.map(record => [
            record.lesson.id,
            record
        ])
    );

    return orderedIds.map(id => {
        const record = byId.get(id);

        const prerequisites =
            record.lesson.prerequisiteLessonIds ?? [];

        const unmetPrerequisites =
            prerequisites.filter(prerequisiteId =>
                byId.get(prerequisiteId).state !==
                    LESSON_STATES.COMPLETED
            );

        return {
            ...record,

            prerequisites,
            unmetPrerequisites,

            available:
                record.state !== LESSON_STATES.NOT_STARTED || unmetPrerequisites.length === 0
        };
    });
}
