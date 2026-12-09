import { validStudyDuration } from "./studyPace.js";
import { getCompetency, EVIDENCE_STAGES } from "./competencies.js";
import { competencyEvidence } from "./competencyEvidence.js";
import { validateCurriculum } from "./curriculum.js";
import { CURRICULUM_TRACKS, PHONETICS_LESSONS } from "./phoneticsCurriculumData.js";
import { LISTENING_CATEGORIES } from "./listeningData.js";
import { TONE_STAGES } from "./toneTraining.js";
import { SENTENCE_PRACTICE_TYPE, SENTENCE_REVIEW_DELAY } from "./sentencePractice.js";
import { comparableToneObservations, recommendToneTraining, toneDiagnostics } from "./toneDiagnostics.js";

export const CURRICULUM_VERSION = 1;
export const STUDY_DURATIONS = [10, 20, 30];
export const RETRIEVAL_DELAY_MS = 24 * 60 * 60 * 1000;
export const PLAN_POLICY = Object.freeze({ recentDays: 14, minContextAnswers: 8, lowContextAccuracy: 0.7 });
const dayMs = 86_400_000;
const listenModes = new Set([...Object.keys(LISTENING_CATEGORIES), ...Object.keys(TONE_STAGES), "mixed"]);
const references = new Set(["syllables", "initials", "finals", "tones", "listening"]);

export function validateLearningPath(tracks, lessons) {
    const ids = new Set();
    const requireId = id => {
        if (typeof id !== "string" || !/^[a-z][a-z0-9.-]*$/.test(id) || ids.has(id)) {
            throw new Error(`Invalid or duplicate curriculum ID: ${id}`);
        }
        ids.add(id);
    };
    if (!Array.isArray(tracks) || !Array.isArray(lessons)) throw new Error("Invalid learning path.");
    const order = validateCurriculum(lessons.map(lesson => ({
        id: lesson.id, prerequisiteLessonIds: lesson.prerequisiteIds
    })));
    const lessonIds = new Set(order);
    const assigned = new Set();
    for (const track of tracks) {
        requireId(track.id);
        if (!track.title || !Array.isArray(track.units) || !track.units.length) throw new Error(`Empty track: ${track.id}`);
        for (const unit of track.units) {
            requireId(unit.id);
            if (!unit.title || !Array.isArray(unit.lessonIds)) throw new Error(`Invalid unit: ${unit.id}`);
            for (const id of unit.lessonIds) {
                if (!lessonIds.has(id) || assigned.has(id)) throw new Error(`Missing or multiply assigned lesson: ${id}`);
                assigned.add(id);
            }
        }
    }
    for (const lesson of lessons) {
        requireId(lesson.id);
        if (!assigned.has(lesson.id) || !lesson.title || !lesson.objective || !lesson.explanation ||
            !references.has(lesson.reference) || !Array.isArray(lesson.competencyIds) || !lesson.competencyIds.length ||
            lesson.competencyIds.some(id => !getCompetency(id)) || !Array.isArray(lesson.stages) ||
            lesson.stages.filter(stage => stage.kind === "instruction").length !== 1 ||
            lesson.stages.filter(stage => stage.kind === "assessment").length !== 1 ||
            lesson.stages.filter(stage => ["practice", "review"].includes(stage.kind)).length > 1) {
            throw new Error(`Incomplete lesson: ${lesson.id}`);
        }
        for (const stage of lesson.stages) {
            requireId(stage.id);
            if (!lesson.competencyIds.includes(stage.competencyId)) throw new Error(`Unknown stage competency: ${stage.id}`);
            const activity = stage.activity;
            if (stage.kind === "instruction" && !activity) continue;
            if (!activity) throw new Error(`Missing activity: ${stage.id}`);
            requireId(activity.id);
            if (["practice", "review"].includes(stage.kind) && activity.kind === "listening" &&
                listenModes.has(activity.category) && (!activity.followUp || listenModes.has(activity.followUp))) continue;
            if (stage.kind !== "assessment" || activity.kind !== "choice" || !activity.question ||
                !activity.feedback || !Array.isArray(activity.answers) || activity.answers.length < 2 ||
                new Set(activity.answers).size !== activity.answers.length ||
                !Number.isInteger(activity.correct) || typeof activity.answers[activity.correct] !== "string") {
                throw new Error(`Invalid activity: ${activity.id}`);
            }
        }
    }
    return order;
}

validateLearningPath(CURRICULUM_TRACKS, PHONETICS_LESSONS);

export const getPhoneticsLesson = id => PHONETICS_LESSONS.find(lesson => lesson.id === id);
export const getPhoneticsActivities = lesson => ({
    instruction: lesson.stages.find(stage => stage.kind === "instruction"),
    assessment: lesson.stages.find(stage => stage.kind === "assessment"),
    practice: lesson.stages.find(stage => ["practice", "review"].includes(stage.kind))
});

export function phoneticsProgress(records) {
    return new Map(records.filter(record => record.itemType === "phonetics-lesson" && getPhoneticsLesson(record.itemId))
        .map(record => [record.itemId, record]));
}

export function priorRetrieval(attempts, itemId, now = Date.now()) {
    return attempts.filter(attempt => attempt.itemId === itemId && attempt.correct && attempt.attemptNumber === 1 &&
        attempt.assistance === "none" && [EVIDENCE_STAGES.INDEPENDENT, EVIDENCE_STAGES.TRANSFER].includes(attempt.metadata?.competency?.stage) &&
        now - Date.parse(attempt.recordedAt) >= RETRIEVAL_DELAY_MS
    ).sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0] ?? null;
}

export function mapCurriculumEvidence(attempts) {
    return attempts.map(attempt => {
        if (attempt.metadata?.competency || ![1, 2].includes(attempt.attemptNumber)) return attempt;
        let mapping;
        let assisted = attempt.assistance !== "none" || attempt.attemptNumber > 1;
        if (attempt.domain === "phonetics" && attempt.exerciseType === "listening-identification") {
            const category = attempt.skill?.replace(/^listening-/, "");
            if (!listenModes.has(category)) return attempt;
            mapping = ["phonetics.perception", "audio-identification"];
        } else if (attempt.domain === "grammar" && attempt.exerciseType === "comprehension") {
            mapping = ["grammar.comprehension", "construction-interpretation"];
            assisted = true; // Legacy recognition exposed the choices.
        } else if (attempt.domain === "grammar" &&
            ["guided-production", "independent-production"].includes(attempt.exerciseType)) {
            mapping = ["grammar.production", "construction-production"];
            assisted ||= attempt.exerciseType === "guided-production";
        } else return attempt;
        return { ...attempt, assistance: assisted && attempt.assistance === "none" ? "partial" : attempt.assistance,
            metadata: { ...attempt.metadata, competency: competencyEvidence(mapping[0],
                assisted ? EVIDENCE_STAGES.SUPPORTED : EVIDENCE_STAGES.INDEPENDENT, mapping[1]) } };
    });
}

export function makeDailyPlan({
    duration = 20, due = 0, packLessons = [], progress = new Map(), attempts = [], sentenceAvailable = false,
    now = Date.now(), policy = PLAN_POLICY
} = {}) {
    if (!validStudyDuration(duration)) throw new RangeError("Unknown study duration.");
    const recent = attempts.filter(row => {
        const age = now - Date.parse(row.recordedAt);
        return age >= 0 && age <= policy.recentDays * dayMs;
    });
    const diagnostics = toneDiagnostics(recent);
    const contextAttempts = comparableToneObservations(diagnostics.observations)
        .filter(row => row.context === "word" && !row.correction && !row.assisted);
    const second = contextAttempts.flatMap(row => row.scored.filter(item => item.position === 1));
    const difficultSecond = second.length >= policy.minContextAnswers &&
        second.filter(item => item.expected === item.submitted).length / second.length < policy.lowContextAccuracy;
    const recommendation = recommendToneTraining(diagnostics.observations);
    const availablePhonetics = PHONETICS_LESSONS.filter(lesson =>
        lesson.prerequisiteIds.every(id => progress.get(id)?.state === "completed")
    );
    const next = availablePhonetics.find(lesson => progress.get(lesson.id)?.state === "in-progress") ??
        availablePhonetics.find(lesson => !progress.has(lesson.id));
    const completed = PHONETICS_LESSONS.filter(lesson => progress.get(lesson.id)?.state === "completed");
    const delayed = completed.find(lesson => {
        const itemId = getPhoneticsActivities(lesson).assessment.activity.id;
        const prior = priorRetrieval(attempts, itemId, now);
        return prior && !attempts.some(row => row.itemId === itemId &&
            row.metadata?.competency?.priorAttemptId === prior.id);
    });
    const availablePack = packLessons.filter(entry => entry.available);
    const pack = availablePack.find(entry => entry.state === "in-progress") ??
        availablePack.find(entry => entry.state !== "completed") ?? availablePack[0];
    const tasks = [];
    let remaining = duration;
    function add(task) {
        if (task.minutes > remaining) return;
        tasks.push(task);
        remaining -= task.minutes;
    }
    if (due > 0) add({
        id: "reviews", title: "Review due vocabulary", go: "vocabulary",
        minutes: Math.min(Math.ceil(due / 2), duration <= 10 ? 3 : Math.min(duration - 4, 7)),
        reason: `${due} due cards. Stop at the suggested time if needed.`
    });
    if (next) add({
        id: "instruction", go: "curriculum", lesson: next.id, minutes: 4, title: next.title,
        reason: progress.has(next.id) ? "Continue this phonetics lesson." : "Next available phonetics lesson."
    });
    const packTask = pack ? {
        id: "pack", go: "lessons", lesson: pack.lesson.id, minutes: 3,
        title: pack.state === "completed" ? "Revisit grammar and sentence retrieval" : "Work on a content-pack lesson",
        reason: pack.lesson.title
    } : null;
    const toneTask = difficultSecond ? {
        id: "phonetics", go: "listening", mode: "tone-second", title: "Listen for the second syllable",
        minutes: 3, reason: `${second.filter(item => item.expected === item.submitted).length}/${second.length} recent independent second-syllable choices matched.`
    } : {
        id: "phonetics", go: "listening", mode: recommendation.stage, target: recommendation.target,
        minutes: 3, title: "Practise tone discrimination", reason: recommendation.reason
    };
    if (difficultSecond) add(toneTask);
    if (packTask) add(packTask);
    if (sentenceAvailable) {
        const reviewed = new Set(attempts.map(row => row.metadata?.competency?.priorAttemptId).filter(Boolean));
        const sentenceDue = attempts.some(row => row.exerciseType === SENTENCE_PRACTICE_TYPE &&
            row.correct && row.attemptNumber === 1 && row.assistance === "none" &&
            [EVIDENCE_STAGES.INDEPENDENT, EVIDENCE_STAGES.TRANSFER].includes(row.metadata?.competency?.stage) &&
            !reviewed.has(row.id) && now - Date.parse(row.recordedAt) >= SENTENCE_REVIEW_DELAY);
        add({
            id: "sentence-practice", go: "practice", review: sentenceDue, minutes: 3,
            title: sentenceDue ? "Retrieve a sentence after a delay" : "Build sentences from familiar material",
            reason: sentenceDue ? "An earlier independent answer is ready to revisit." : "Reuse words and constructions from completed stages."
        });
    }
    if (!difficultSecond) add(toneTask);
    if (delayed) add({
        id: "delayed", go: "curriculum", title: "Try a delayed retrieval check", lesson: delayed.id,
        review: true, minutes: 2, reason: delayed.title
    });
    if (completed.length) add({
        id: "cumulative", go: "listening", mode: "mixed", title: "Mix contrasts in cumulative review",
        minutes: 4, reason: "Revisit tones, initials and finals in one practice block."
    });
    return { duration, minutes: duration - remaining, tasks };
}
