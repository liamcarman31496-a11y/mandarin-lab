import { recordAttempt, ASSISTANCE_LEVELS, LEARNING_DOMAINS } from "./evidence.js";
import { LISTENING_CATEGORIES, STIMULI } from "./listeningData.js";

import { competencyEvidence } from "./competencyEvidence.js";
import { EVIDENCE_STAGES } from "./competencies.js";
import { TONE_STAGES, makeToneTraining } from "./toneTraining.js";

export const LISTENING_TYPE = "listening-identification";

function shuffle(values, random) {
    const result = [...values];
    for (let index = result.length - 1; index > 0; index--) {
        const swap = Math.floor(random() * (index + 1));
        [result[index], result[swap]] = [result[swap], result[index]];
    }
    return result;
}

function interleave(groups, random) {
    const result = [];
    const pending = groups.map(group => [...group]);
    while (pending.some(group => group.length)) {
        for (const group of shuffle(pending, random)) {
            if (group.length) result.push(group.shift());
        }
    }
    return result;
}

function groupBy(items, key) {
    const groups = new Map();
    for (const item of items) {
        const value = item[key];
        if (!groups.has(value)) groups.set(value, []);
        groups.get(value).push(item);
    }
    return [...groups.values()];
}

function balanced(category, random) {
    const pool = STIMULI.filter(stimulus => stimulus.category === category);
    return interleave(groupBy(pool, "answer").map(group =>
        interleave(groupBy(group, "contrast").map(items => shuffle(items, random)), random)
    ), random);
}

export function makeListeningExercises(category, { random = Math.random, target } = {}) {
    if (Object.hasOwn(TONE_STAGES, category)) {
        return makeToneTraining(category, values => shuffle(values, random), target).map(stimulus => ({
            stimulus,
            source: shuffle(stimulus.sources, random)[0],
            options: shuffle(Object.keys(stimulus.options), random)
        }));
    }
    const categories = category === "mixed" ? Object.keys(LISTENING_CATEGORIES) : [category];
    const size = { tone: 8, pair: 15, aspiration: 12, place: 6, nasal: 12, mixed: 20 }[category];
    if (!size) throw new RangeError("Unknown listening category.");
    const queues = categories.map(value => balanced(value, random));
    return interleave(queues, random).slice(0, size).map(stimulus => {
        const keys = Object.keys(stimulus.options);
        const distractors = keys.filter(key => key !== stimulus.answer);
        const alternatives = stimulus.category === "pair"
            ? shuffle(distractors.filter(key =>
                key[0] === stimulus.answer[0] || key[1] === stimulus.answer[1]
            ), random).slice(0, 3)
            : distractors;
        return {
            stimulus,
            source: shuffle(stimulus.sources, random)[0],
            options: shuffle([stimulus.answer, ...alternatives], random)
        };
    });
}

export function createListeningSession(category, {
    random, target, curriculum, id = crypto.randomUUID(), persist = recordAttempt
} = {}) {
    const exercises = makeListeningExercises(category, { random, target });
    const attempts = [];
    const skipped = new Set();
    let index = 0;
    let playbackCount = 0;
    let playback = { normal: 0, slow: 0 };
    const configurations = new Map();
    let assisted = false;
    let started = performance.now();
    let pending = false;
    let persistenceError = null;

    return {
        exercises, attempts, skipped,
        get index() { return index; },
        get current() { return exercises[index]; },
        get played() { return playbackCount > 0; },
        get replays() { return Math.max(0, playbackCount - 1); },
        get assisted() { return assisted; },
        get saving() { return pending; },
        get saveError() { return persistenceError; },
        get latest() { return attempts.findLast(attempt => attempt.index === index); },
        heard(speed = "normal", configuration) {
            if (!exercises[index] || pending || !Object.hasOwn(playback, speed)) return;
            playbackCount++;
            playback[speed]++;
            if (configuration) {
                const key = JSON.stringify([speed, configuration]);
                const previous = configurations.get(key);
                if (previous) previous.count++;
                else configurations.set(key, { ...configuration, speed, count: 1 });
            }
        },
        hint() { if (!this.latest && this.current?.stimulus.category !== "tone-benchmark") assisted = true; },
        async submit(answer) {
            if (pending || persistenceError || !this.current || !this.played ||
                !this.current.options.includes(answer) || this.latest?.correct ||
                this.latest?.attemptNumber >= 2) return false;
            const { stimulus, source } = this.current;
            const previous = this.latest;
            const attemptNumber = previous ? 2 : 1;
            const replayCount = this.replays - (previous?.replayCount ?? 0);
            const assistance = attemptNumber > 1 ? ASSISTANCE_LEVELS.FULL
                : assisted || stimulus.toneTask?.supplied ? ASSISTANCE_LEVELS.PARTIAL : ASSISTANCE_LEVELS.NONE;
            const metadata = {
                contrast: stimulus.contrast,
                audioKind: source.kind,
                speakerId: source.speakerId,
                sourceId: source.id,
                replayCount,
                correction: attemptNumber > 1,
                hintRequested: assisted,
                playback: { ...playback },
                ...(configurations.size ? { audioConfigurations: [...configurations.values()] } : {}),
                ...(curriculum ? {
                    curriculumActivityId: curriculum.activityId,
                    competency: competencyEvidence("phonetics.perception",
                        assistance === ASSISTANCE_LEVELS.NONE ? EVIDENCE_STAGES.INDEPENDENT : EVIDENCE_STAGES.SUPPORTED,
                        "audio-identification")
                } : {}),
                ...(stimulus.toneTask ? { toneTask: stimulus.toneTask } : {})
            };
            const attempt = {
                index, attemptNumber,
                correct: answer === stimulus.answer,
                assistance,
                replayCount,
                answer, contrast: stimulus.contrast,
                sessionId: id,
                skill: `listening-${stimulus.category}`,
                submittedAnswer: answer,
                expectedAnswer: stimulus.answer,
                metadata
            };
            const payload = {
                id: `listening:${id}:${index}:${attemptNumber}`,
                sessionId: id,
                exerciseId: stimulus.id,
                exerciseType: LISTENING_TYPE,
                itemId: stimulus.id,
                domain: LEARNING_DOMAINS.PHONETICS,
                skill: `listening-${stimulus.category}`,
                ...(curriculum ? { lessonId: curriculum.lessonId, stageId: curriculum.stageId } : {}),
                attemptNumber,
                correct: attempt.correct,
                assistance: attempt.assistance,
                responseTimeMs: Math.max(0, Math.round(performance.now() - started)),
                submittedAnswer: answer,
                expectedAnswer: stimulus.answer,
                metadata
            };
            attempts.push(attempt);
            playback = { normal: 0, slow: 0 };
            configurations.clear();
            await this.save(payload);
            return true;
        },
        async save(payload) {
            pending = true;
            try {
                await persist(payload);
                persistenceError = null;
            } catch {
                persistenceError = payload;
            } finally {
                pending = false;
            }
        },
        async retrySave() {
            if (persistenceError && !pending) await this.save(persistenceError);
        },
        next({ skip = false } = {}) {
            if (!this.current || pending || persistenceError || (!this.latest && !skip)) return false;
            if (!this.latest) skipped.add(index);
            index++;
            playbackCount = 0;
            playback = { normal: 0, slow: 0 };
            configurations.clear();
            assisted = false;
            started = performance.now();
            return true;
        }
    };
}

export function listeningStats(attempts) {
    const empty = { first: 0, correct: 0, unassistedCorrect: 0, assisted: 0, replays: 0, corrections: 0, corrected: 0 };
    const totals = { ...empty };
    const contrasts = new Map();
    for (const attempt of attempts) {
        const contrast = attempt.contrast ?? attempt.metadata?.contrast;
        if (!contrast) continue;
        if (!contrasts.has(contrast)) contrasts.set(contrast, { ...empty });
        const group = contrasts.get(contrast);
        for (const summary of [totals, group]) {
            summary.replays += attempt.replayCount ?? attempt.metadata?.replayCount ?? 0;
            if (attempt.attemptNumber === 1) {
                summary.first++;
                summary.correct += Number(attempt.correct);
                summary.assisted += Number(attempt.assistance !== ASSISTANCE_LEVELS.NONE);
                summary.unassistedCorrect += Number(attempt.correct && attempt.assistance === ASSISTANCE_LEVELS.NONE);
            } else {
                summary.corrections++;
                summary.corrected += Number(attempt.correct);
            }
        }
    }
    return { totals, contrasts: [...contrasts] };
}
