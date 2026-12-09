export const DIAGNOSTIC_THRESHOLDS = Object.freeze({
    sessions: 2,
    observations: 12,
    perSession: 4,
    advanceAccuracy: 0.8,
    weakAccuracy: 0.65,
    contrastObservations: 4,
    benchmarkInterval: 3,
    recentSessions: 6
});

const stages = ["tone-isolated", "tone-first", "tone-second", "tone-supported", "tone-targeted", "tone-benchmark"];
const rate = (count, correct) => ({ count, correct });
const bucket = () => rate(0, 0);
const lexical = value => Number.isInteger(value) && value >= 1 && value <= 4;

function answerDigits(value) {
    return typeof value === "string" && /^[1-4]{1,2}$/.test(value) ? [...value].map(Number) : [];
}

function playbackProfile(configurations) {
    if (!Array.isArray(configurations) || !configurations.length) return null;
    const keys = configurations.map(item => item && typeof item.name === "string" &&
        typeof item.lang === "string" && typeof item.uri === "string" &&
        Number.isFinite(item.rate) && Number.isFinite(item.pitch)
        ? JSON.stringify([item.name, item.lang, item.uri, item.rate, item.pitch]) : null);
    return keys.every(key => key && key === keys[0]) ? keys[0] : "mixed";
}

export function comparableToneObservations(rows) {
    const latest = rows.filter(row => !row.correction && row.audioProfile && row.audioProfile !== "mixed")
        .reduce((recent, row) => !recent || row.date >= recent.date ? row : recent, null);
    return rows.filter(row => (row.audioProfile ?? null) === (latest?.audioProfile ?? null));
}

// Legacy pair answers contain both choices even when the overall answer was wrong.
export function toneObservation(attempt) {
    const task = attempt.metadata?.toneTask;
    let stage = task?.stage;
    let expected = task?.expected;
    let positions = task?.positions;
    let context = task?.context;
    if (!task) {
        if (attempt.skill === "listening-pair") {
            stage = "legacy-pair";
            positions = [0, 1];
            context = "word";
        } else if (attempt.skill === "listening-tone") {
            stage = "tone-isolated";
            positions = [0];
            context = "isolated";
        } else return null;
        expected = answerDigits(attempt.expectedAnswer);
    }
    const selected = answerDigits(attempt.submittedAnswer);
    if (![...stages, "legacy-pair"].includes(stage) || !Array.isArray(expected) ||
        expected.length !== (context === "isolated" ? 1 : 2) || !expected.every(lexical) ||
        expected.join("") === "33" || !Array.isArray(positions) || !positions.length ||
        !positions.every(position => Number.isInteger(position) && position >= 0 && position < expected.length) ||
        new Set(positions).size !== positions.length ||
        (selected.length !== expected.length && selected.length !== positions.length) ||
        ![1, 2].includes(attempt.attemptNumber)) return null;
    const supplied = task?.supplied;
    const scored = positions.map((position, index) => ({
        position, expected: expected[position], submitted: selected[selected.length === expected.length ? position : index],
        neighbor: expected.length === 2 ? expected[1 - position] : null
    })).filter(entry => entry.position !== supplied?.position);
    if (!scored.length) return null;

    const playback = attempt.metadata?.playback;
    const normal = Number.isInteger(playback?.normal) && playback.normal > 0;
    const slow = Number.isInteger(playback?.slow) && playback.slow > 0;
    return {
        stage, context, scored, correct: scored.every(entry => entry.expected === entry.submitted),
        correction: attempt.attemptNumber === 2,
        scaffolded: Boolean(supplied),
        assisted: attempt.assistance !== "none" || Boolean(supplied),
        hint: attempt.metadata?.hintRequested ?? (attempt.attemptNumber === 1 && attempt.assistance === "partial"),
        audioProfile: playbackProfile(attempt.metadata?.audioConfigurations),
        speed: normal ? slow ? "both" : "normal" : slow ? "slow" : "unknown",
        replays: Number.isInteger(attempt.metadata?.replayCount) && attempt.metadata.replayCount >= 0
            ? attempt.metadata.replayCount : null,
        sessionId: attempt.sessionId,
        date: attempt.recordedAt
    };
}

function record(counter, correct) {
    counter.count++;
    counter.correct += Number(correct);
}

export function toneDiagnostics(attempts) {
    const observations = attempts.map(toneObservation).filter(Boolean);
    const first = bucket();
    const second = bucket();
    const pairs = bucket();
    const isolated = bucket();
    const corrections = bucket();
    const assistance = { independent: bucket(), assisted: bucket() };
    const speed = { normal: bucket(), slow: bucket(), both: bucket(), unknown: bucket() };
    const profiles = new Map();
    const replay = { none: bucket(), withReplay: bucket(), unknown: bucket(), total: 0 };
    const matrices = Array.from({ length: 2 }, () =>
        Array.from({ length: 4 }, () => Array(4).fill(0))
    );
    const neighbors = new Map();
    const toneAccuracy = Array.from({ length: 4 }, bucket);
    const sessions = new Map();
    let hints = 0;
    for (const row of observations) {
        if (row.correction) {
            record(corrections, row.correct);
            continue;
        }
        record(assistance[row.assisted ? "assisted" : "independent"], row.correct);
        record(speed[row.speed], row.correct);
        if (!profiles.has(row.audioProfile)) profiles.set(row.audioProfile, bucket());
        record(profiles.get(row.audioProfile), row.correct);
        record(replay[row.replays === null ? "unknown" : row.replays > 0 ? "withReplay" : "none"], row.correct);
        replay.total += row.replays ?? 0;
        hints += Number(row.hint);
        if (row.sessionId) {
            if (!sessions.has(row.sessionId)) sessions.set(row.sessionId, { ...bucket(), date: row.date, stage: row.stage });
            const session = sessions.get(row.sessionId);
            if (session.stage !== row.stage) session.stage = "mixed";
            record(session, row.correct);
        }
        if (row.context === "isolated") {
            record(isolated, row.correct);
            continue;
        }
        if (row.scored.length === 2) record(pairs, row.correct);
        for (const entry of row.scored) {
            const { position, expected, submitted, neighbor } = entry;
            const correct = expected === submitted;
            record(position === 0 ? first : second, correct);
            record(toneAccuracy[expected - 1], correct);
            matrices[position][expected - 1][submitted - 1]++;
            const key = `${position}:${expected}:${neighbor}`;
            if (!neighbors.has(key)) neighbors.set(key, { ...bucket(), position, tone: expected, neighbor });
            record(neighbors.get(key), correct);
        }
    }
    return { observations, first, second, pairs, isolated, corrections, assistance, speed, profiles, replay,
        matrices, neighbors: [...neighbors.values()], toneAccuracy, sessions: [...sessions.values()], hints };
}

export function recommendToneTraining(observations, limits = DIAGNOSTIC_THRESHOLDS) {
    const first = comparableToneObservations(observations).filter(row => !row.correction && row.sessionId);
    const sessionIds = [...new Set(first.map(row => row.sessionId))];
    const recent = first.filter(row => sessionIds.slice(-limits.recentSessions).includes(row.sessionId));
    // Unknown historical playback can inform trends but supplies no normal-speed gate evidence.
    function qualifying(stage) {
        const rows = first.filter(row => row.stage === stage && row.speed === "normal" &&
            !row.hint && (!row.assisted || row.scaffolded));
        const bySession = new Map();
        for (const row of rows) {
            if (!bySession.has(row.sessionId)) bySession.set(row.sessionId, []);
            bySession.get(row.sessionId).push(row);
        }
        const sessions = [...bySession.values()].filter(group => group.length >= limits.perSession)
            .slice(-limits.recentSessions);
        return { rows: sessions.flat(), sessions: sessions.length };
    }
    function weakestContrast(rows) {
        const contexts = new Map();
        const tones = new Map();
        for (const row of rows) for (const entry of row.scored) {
            const { position, expected, neighbor, submitted } = entry;
            if (neighbor === null) continue;
            for (const [groups, adjacent] of [[contexts, neighbor], [tones, null]]) {
                const key = `${position}:${expected}:${adjacent}`;
                if (!groups.has(key)) groups.set(key, { ...bucket(), position, tone: expected,
                    neighbor: adjacent, substitutions: [0, 0, 0, 0], sessions: new Set() });
                const contrast = groups.get(key);
                record(contrast, expected === submitted);
                contrast.sessions.add(row.sessionId);
                if (expected !== submitted) contrast.substitutions[submitted - 1]++;
            }
        }
        const weak = [contexts, tones].map(groups => [...groups.values()].filter(group =>
            group.count >= limits.contrastObservations && group.sessions.size >= limits.sessions &&
            group.correct / group.count < limits.weakAccuracy
        ).sort((a, b) => a.correct / a.count - b.correct / b.count || b.count - a.count)[0]).find(Boolean);
        if (!weak) return null;
        const confusedWith = weak.substitutions.indexOf(Math.max(...weak.substitutions)) + 1;
        return { position: weak.position, tone: weak.tone, neighbor: weak.neighbor, confusedWith,
            count: weak.count, correct: weak.correct };
    }
    const lastBenchmark = sessionIds.findLastIndex(id => first.some(row =>
        row.sessionId === id && row.stage === "tone-benchmark" && row.speed === "normal"
    ));
    const retest = lastBenchmark >= 0 && sessionIds.length - lastBenchmark - 1 >= limits.benchmarkInterval;
    if (retest) return { stage: "tone-benchmark", reason: "Recheck independent tone pairs after recent practice." };

    for (const stage of stages.slice(0, -1)) {
        const { rows, sessions } = qualifying(stage);
        const correct = rows.filter(row => row.correct).length;
        if (sessions < limits.sessions || rows.length < limits.observations) {
            const target = stage === "tone-targeted" ? weakestContrast(recent.filter(row =>
                ["tone-first", "tone-second", "tone-benchmark"].includes(row.stage) &&
                row.speed === "normal" && !row.assisted
            )) : null;
            return { stage, target, reason: `Gather more practice evidence for this stage (${correct}/${rows.length} eligible answers, ${sessions} qualifying sessions).` };
        }
        if (correct / rows.length < limits.advanceAccuracy) {
            const target = stage === "tone-targeted" ? weakestContrast(rows) : null;
            return { stage, target, reason: `Revisit this stage (${correct}/${rows.length} across ${sessions} sessions).` };
        }
    }
    const target = weakestContrast(recent.filter(row =>
        row.stage === "tone-benchmark" && row.speed === "normal" && !row.assisted
    ));
    if (target) return {
        stage: "tone-targeted", target,
        reason: `Practise tone ${target.tone} in syllable ${target.position + 1}${target.neighbor ? ` next to tone ${target.neighbor}` : ""} (${target.correct}/${target.count}).`
    };
    return { stage: "tone-benchmark", reason: "Try an independent tone-pair benchmark to check transfer." };
}
